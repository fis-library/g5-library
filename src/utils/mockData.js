// Datos fijos que simulan Catálogo y Autenticación (G1) mientras no hablamos con ellos.
const books = require('../data/books.json');
const users = require('../data/users.json');

const byId = (items) => new Map(items.map((item) => [item.id, item]));
const bookIndex = byId(books);
const userIndex = byId(users);

module.exports = {
  // Futuro: GET /api/v1/books/{bookId} de Catálogo.
  getBook: (id) => bookIndex.get(id) ?? null,
  getUser: (id) => userIndex.get(id) ?? null,
};
