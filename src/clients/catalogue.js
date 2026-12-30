// Cliente de Catálogo (G1), simulado con data/books.json. Las funciones son asíncronas para poder
// sustituirlas por las llamadas reales sin tocar el servicio:
// - getBook:   GET  /api/v1/catalogue/books/{bookId} (view=summary no trae el ISBN)
// - addByIsbn: POST /api/v1/catalogue/books/isbn/{isbn}, con el token del usuario
const books = require('../data/books.json');

const toSummary = ({ id, title, authors, isbn, coverUrl }) => ({ id, title, authors, isbn, coverUrl });
const find = (matches) => {
  const book = books.find(matches);
  return book ? toSummary(book) : null;
};

module.exports = {
  // Devuelven null si el libro no existe.
  getBook: async (bookId) => find((book) => book.id === bookId),
  addByIsbn: async (isbn13) => find((book) => book.isbn === isbn13),
};
