// Reglas de los libros de la biblioteca (FREQ-001 a FREQ-006 y FREQ-008).
// Pendiente, cuando existan Loan y BookList: no quitar un libro prestado ni su «lo tengo» (409), y
// sacarlo de las listas al quitarlo.
const { isValidObjectId } = require('mongoose');
const { Entry, COLLATION } = require('../models');
const catalogue = require('../clients/catalogue');
const events = require('../utils/events');
const ApiError = require('../utils/apiError');
const { DUPLICATE_KEY } = require('../utils/mongoErrors');
const { containsText } = require('../utils/textSearch');

const list = async (userId, { status, owned, wishlist, q, sort, limit, offset }) => {
  const filter = { userId };
  if (status !== undefined) filter.status = status;
  if (owned !== undefined) filter.owned = owned;
  if (wishlist !== undefined) filter.wishlist = wishlist;
  if (q?.trim()) {
    const text = containsText(q);
    filter.$or = [{ 'book.title': text }, { 'book.authors': text }];
  }
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.endsWith('title') ? 'book.title' : 'createdAt';
  const [items, total] = await Promise.all([
    // _id desempata: sin él, un libro podría repetirse entre páginas.
    Entry.find(filter).sort({ [field]: direction, _id: direction }).collation(COLLATION).skip(offset).limit(limit),
    Entry.countDocuments(filter),
  ]);
  return { items, total, limit, offset };
};

const entryNotFound = () => new ApiError(404, 'ENTRY_NOT_FOUND', 'Ese libro no está en tu biblioteca.');

// El libro de otro usuario responde igual que uno que no existe.
const get = async (userId, entryId) => {
  const entry = isValidObjectId(entryId) ? await Entry.findOne({ _id: entryId, userId }) : null;
  if (!entry) throw entryNotFound();
  return entry;
};

const findInCatalogue = async ({ bookId, isbn }) => {
  const book = isbn ? await catalogue.addByIsbn(isbn) : await catalogue.getBook(bookId);
  if (!book) throw new ApiError(422, 'BOOK_NOT_FOUND', 'No hemos encontrado ese libro en el catálogo.');
  return book;
};

// Datos propuestos en broker.md (repositorio docs), por confirmar con G3. Solo para cambios del usuario.
// Un libro añadido ya como leído va sin fecha, para no contar en rachas ni estadísticas por periodo.
const publishStatus = ({ userId, bookId, status, updatedAt }, previousStatus) =>
  events.publish('library.book.status_changed', {
    userId,
    bookId,
    previousStatus,
    status,
    completedAt: status === 'READ' && previousStatus !== null ? updatedAt.toISOString() : null,
  });

const add = async (userId, { bookId, isbn, ...editable }) => {
  const book = await findInCatalogue({ bookId, isbn });
  const { title, authors, coverUrl } = book;
  const snapshot = { title, authors, coverUrl, isbn: isbn ?? book.isbn };
  try {
    const entry = await Entry.create({ userId, bookId: book.id, book: snapshot, ...editable });
    if (entry.status !== 'PENDING') publishStatus(entry, null);
    return entry;
  } catch (err) {
    // Lo garantiza el índice único, también con dos altas a la vez.
    if (err.code === DUPLICATE_KEY) throw new ApiError(409, 'ENTRY_ALREADY_EXISTS', 'Ya está en tu biblioteca.');
    throw err;
  }
};

const update = async (userId, entryId, editable) => {
  const entry = await get(userId, entryId);
  const previousStatus = entry.status;
  try {
    await entry.set(editable).save();
  } catch (err) {
    // Otro cambio se ha adelantado: si lo ha quitado es un 404; si lo ha editado, errorHandler responde 409.
    if (err.name === 'VersionError' && !(await Entry.exists({ _id: entry._id }))) throw entryNotFound();
    throw err;
  }
  if (entry.status !== previousStatus) publishStatus(entry, previousStatus);
  return entry;
};

const remove = async (userId, entryId) => {
  const entry = await get(userId, entryId);
  const { deletedCount } = await entry.deleteOne();
  // Otra petición lo ha quitado después de leerlo.
  if (deletedCount === 0) throw entryNotFound();
};

module.exports = { list, get, add, update, remove };
