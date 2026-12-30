// Todas las rutas del micro. De aquí salen el router y el documento OpenAPI.
// Para implementar una: añade "handler" con la función que la atiende y, para la documentación,
// "query" (parámetros), "body" (esquema), "success" ([estado, esquema]) y "errors" ({ estado: descripción }).
const books = require('../controllers/books');
const { entryParams } = require('../openapiSchemas');

const BOOKS = 'Libros';
const LISTS = 'Listas';
const LOANS = 'Préstamos';
const SERVICES = 'Otros microservicios';

const route = (method, path, tag, summary, requirements, options = {}) => ({
  method,
  path,
  tag,
  summary,
  requirements,
  access: 'user', // user | sameUser | public
  ...options,
});

const sameUser = { access: 'sameUser' };

const INVALID = 'Datos no válidos (VALIDATION_ERROR)';
const NO_ENTRY = 'No está en la biblioteca del usuario (ENTRY_NOT_FOUND)';

const routes = [
  route('get', '/books', BOOKS, 'Ver mi biblioteca (filtros, búsqueda, orden)', 'FREQ-002', {
    handler: books.list, query: entryParams, success: [200, 'EntryPage'], errors: { 400: INVALID },
  }),
  route('post', '/books', BOOKS, 'Añadir un libro', 'FREQ-001, FREQ-006', {
    handler: books.add, body: 'NewEntry', success: [201, 'Entry'],
    errors: {
      400: INVALID,
      409: 'Ya está en la biblioteca (ENTRY_ALREADY_EXISTS)',
      422: 'No está en el catálogo (BOOK_NOT_FOUND)',
    },
  }),
  route('get', '/books/:entryId', BOOKS, 'Detalle de un libro de mi biblioteca', 'FREQ-003', {
    handler: books.get, success: [200, 'Entry'], errors: { 404: NO_ENTRY },
  }),
  route('put', '/books/:entryId', BOOKS, 'Editar un libro o cambiar su estado de lectura', 'FREQ-004, FREQ-005, FREQ-006', {
    handler: books.update, body: 'EntryUpdate', success: [200, 'Entry'],
    errors: { 400: INVALID, 404: NO_ENTRY, 409: 'Ha cambiado mientras se editaba (CONFLICT)' },
  }),
  route('delete', '/books/:entryId', BOOKS, 'Quitar un libro', 'FREQ-008', {
    handler: books.remove, success: [204], errors: { 404: NO_ENTRY },
  }),

  route('get', '/lists', LISTS, 'Ver mis listas', 'FREQ-012'),
  route('post', '/lists', LISTS, 'Crear una lista', 'FREQ-011, PREQ-002'),
  route('get', '/lists/:listId', LISTS, 'Ver una lista y su contenido', 'FREQ-012'),
  route('put', '/lists/:listId', LISTS, 'Cambiar el nombre de una lista', 'FREQ-013'),
  route('delete', '/lists/:listId', LISTS, 'Borrar una lista', 'FREQ-014'),
  route('put', '/lists/:listId/books/:entryId', LISTS, 'Añadir un libro a una lista', 'FREQ-015'),
  route('delete', '/lists/:listId/books/:entryId', LISTS, 'Quitar un libro de una lista', 'FREQ-015'),

  route('get', '/loans', LOANS, 'Ver mis préstamos', 'FREQ-018'),
  route('post', '/loans', LOANS, 'Registrar un préstamo', 'FREQ-017, FREQ-022, PREQ-003'),
  route('get', '/loans/:loanId', LOANS, 'Ver un préstamo', 'FREQ-018'),
  route('put', '/loans/:loanId', LOANS, 'Editar un préstamo o ampliar el plazo', 'FREQ-019, FREQ-022'),
  route('delete', '/loans/:loanId', LOANS, 'Borrar un préstamo', 'FREQ-021, FREQ-022'),
  route('put', '/loans/:loanId/return', LOANS, 'Anotar la devolución', 'FREQ-020, FREQ-022'),

  route('get', '/usage/me', 'Plan', 'Uso de los límites del plan', 'FREQ-026'),

  // Para otros micros (contratos propuestos, por acordar).
  route('get', '/users/:userId/books', SERVICES, 'Libros de un usuario', 'FREQ-010', sameUser),
  route('post', '/users/:userId/books', SERVICES, 'Guardar en la wishlist una recomendación aceptada', 'FREQ-009', sameUser),
  route('get', '/users/:userId/books/:bookId', SERVICES, 'Estado de un libro en la biblioteca', 'FREQ-010', sameUser),
  route('put', '/users/:userId/books/:bookId/status', SERVICES, 'Actualizar el estado desde Progreso', 'FREQ-007', sameUser),
  route('post', '/users/:userId/buddy-reads', SERVICES, 'Actualizar las listas de buddy reads', 'FREQ-016', sameUser),
];

// Solo en la API dummy.
const devRoutes = [
  route('post', '/dev/events', 'Interna', 'Simula un evento entrante (user.deleted)', 'FREQ-025', { access: 'public' }),
];

module.exports = { routes, devRoutes };
