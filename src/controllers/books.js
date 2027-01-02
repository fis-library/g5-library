// Traducen entre HTTP y el servicio: validan la petición, llaman a la regla de negocio y eligen la respuesta.
// No capturan errores: Express 5 los pasa a errorHandler, también los de funciones asíncronas.
const books = require('../services/books');
const { parseNewEntry, parseEntryUpdate, parseEntryQuery } = require('../validators/books');

const list = async (req, res) => {
  res.json(await books.list(req.user.id, parseEntryQuery(req.query)));
};

const get = async (req, res) => {
  res.json(await books.get(req.user.id, req.params.entryId));
};

const add = async (req, res) => {
  const entry = await books.add(req.user.id, parseNewEntry(req.body));
  res.status(201).location(`${req.baseUrl}/books/${entry.id}`).json(entry);
};

const update = async (req, res) => {
  res.json(await books.update(req.user.id, req.params.entryId, parseEntryUpdate(req.body)));
};

const remove = async (req, res) => {
  await books.remove(req.user.id, req.params.entryId);
  res.status(204).end();
};

module.exports = { list, get, add, update, remove };
