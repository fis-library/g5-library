// Validan lo que llega por HTTP y devuelven los datos listos para el servicio.
const { READING_STATUSES, FORMATS } = require('../models');
const { parsePage } = require('../utils/pagination');
const { toIsbn13 } = require('../utils/isbn');
const { isText, throwIfErrors, checkBody } = require('./common');

const SORTS = ['createdAt', '-createdAt', 'title', '-title'];
const BOOK_ID_MAX = 100;
const EDITABLE = ['status', 'owned', 'wishlist', 'formats'];

const oneOf = (values) => `Debe ser uno de: ${values.join(', ')}.`;

const isFormatList = (value) =>
  Array.isArray(value) && value.every((f) => FORMATS.includes(f)) && new Set(value).size === value.length;

// Lo omitido queda en su valor por defecto, también en PUT, que sustituye todos los campos editables.
const parseEditable = ({ status = 'PENDING', owned = false, wishlist = false, formats = [] }, errors) => {
  if (!READING_STATUSES.includes(status)) errors.status = oneOf(READING_STATUSES);
  if (typeof owned !== 'boolean') errors.owned = 'Debe ser true o false.';
  if (typeof wishlist !== 'boolean') errors.wishlist = 'Debe ser true o false.';
  if (owned === true && wishlist === true) errors.wishlist = 'Es incompatible con owned.';
  if (!isFormatList(formats)) errors.formats = `Debe ser una lista sin repetidos de: ${FORMATS.join(', ')}.`;
  return { status, owned, wishlist, formats };
};

const parseNewEntry = (body) => {
  const errors = checkBody(body, ['bookId', 'isbn', ...EDITABLE]);
  const { bookId, isbn } = body;
  const isbn13 = isbn === undefined ? undefined : toIsbn13(isbn);
  if ((bookId === undefined) === (isbn === undefined)) {
    errors.bookId = 'Indica bookId o isbn, solo uno de los dos.';
  } else if (bookId !== undefined && !isText(bookId, BOOK_ID_MAX)) {
    errors.bookId = `Debe ser un texto de hasta ${BOOK_ID_MAX} caracteres.`;
  } else if (isbn13 === null) {
    errors.isbn = 'Debe ser un ISBN-10 o ISBN-13 válido.';
  }
  const editable = parseEditable(body, errors);
  throwIfErrors(errors);
  return { bookId: bookId?.trim(), isbn: isbn13, ...editable };
};

const parseEntryUpdate = (body) => {
  const errors = checkBody(body, EDITABLE);
  const editable = parseEditable(body, errors);
  if (body.status === undefined) errors.status = 'Es obligatorio.';
  throwIfErrors(errors);
  return editable;
};

const parseBoolean = (query, name, errors) => {
  if (query[name] === undefined) return undefined;
  if (!['true', 'false'].includes(query[name])) errors[name] = 'Debe ser true o false.';
  return query[name] === 'true';
};

const parseEntryQuery = (query) => {
  const errors = {};
  const { status, q, sort = '-createdAt' } = query;
  if (status !== undefined && !READING_STATUSES.includes(status)) errors.status = oneOf(READING_STATUSES);
  // MongoDB no admite el carácter nulo en una expresión regular y daría un 500.
  if (q !== undefined && (typeof q !== 'string' || q.length > 200 || q.includes('\0'))) {
    errors.q = 'Debe ser un texto de hasta 200 caracteres, sin caracteres nulos.';
  }
  if (!SORTS.includes(sort)) errors.sort = oneOf(SORTS);
  const owned = parseBoolean(query, 'owned', errors);
  const wishlist = parseBoolean(query, 'wishlist', errors);
  const page = parsePage(query, errors);
  throwIfErrors(errors);
  return { status, owned, wishlist, q, sort, ...page };
};

module.exports = { parseNewEntry, parseEntryUpdate, parseEntryQuery, SORTS, BOOK_ID_MAX };
