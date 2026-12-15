// Todas las rutas del micro. De aquí salen el router y el documento OpenAPI.
// Para implementar una: añade "handler" con la función que la atiende.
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

const routes = [
  route('get', '/library/books', BOOKS, 'Ver mi biblioteca (filtros, búsqueda, orden)', 'FREQ-002'),
  route('post', '/library/books', BOOKS, 'Añadir un libro', 'FREQ-001, PREQ-001'),
  route('get', '/library/books/:entryId', BOOKS, 'Detalle de un libro de mi biblioteca', 'FREQ-003'),
  route('put', '/library/books/:entryId', BOOKS, 'Editar un libro o cambiar su estado de lectura', 'FREQ-004, FREQ-005, FREQ-006'),
  route('delete', '/library/books/:entryId', BOOKS, 'Quitar un libro', 'FREQ-008'),

  route('get', '/library/lists', LISTS, 'Ver mis listas', 'FREQ-012'),
  route('post', '/library/lists', LISTS, 'Crear una lista', 'FREQ-011, PREQ-002'),
  route('get', '/library/lists/:listId', LISTS, 'Ver una lista y su contenido', 'FREQ-012'),
  route('put', '/library/lists/:listId', LISTS, 'Cambiar el nombre de una lista', 'FREQ-013'),
  route('delete', '/library/lists/:listId', LISTS, 'Borrar una lista', 'FREQ-014'),
  route('put', '/library/lists/:listId/books/:entryId', LISTS, 'Añadir un libro a una lista', 'FREQ-015'),
  route('delete', '/library/lists/:listId/books/:entryId', LISTS, 'Quitar un libro de una lista', 'FREQ-015'),

  route('get', '/library/loans', LOANS, 'Ver mis préstamos', 'FREQ-018'),
  route('post', '/library/loans', LOANS, 'Registrar un préstamo', 'FREQ-017, FREQ-022, PREQ-003'),
  route('get', '/library/loans/:loanId', LOANS, 'Ver un préstamo', 'FREQ-018'),
  route('put', '/library/loans/:loanId', LOANS, 'Editar un préstamo o ampliar el plazo', 'FREQ-019, FREQ-022'),
  route('delete', '/library/loans/:loanId', LOANS, 'Borrar un préstamo', 'FREQ-021, FREQ-022'),
  route('put', '/library/loans/:loanId/return', LOANS, 'Anotar la devolución', 'FREQ-020, FREQ-022'),

  route('get', '/library-usage/me', 'Plan', 'Uso de los límites del plan', 'FREQ-026'),

  // Para otros micros (contratos propuestos, por acordar).
  route('get', '/users/:userId/library/books', SERVICES, 'Libros de un usuario', 'FREQ-010', sameUser),
  route('post', '/users/:userId/library/books', SERVICES, 'Guardar en la wishlist una recomendación aceptada', 'FREQ-009', sameUser),
  route('get', '/users/:userId/library/books/:bookId', SERVICES, 'Estado de un libro en la biblioteca', 'FREQ-010', sameUser),
  route('put', '/users/:userId/library/books/:bookId/status', SERVICES, 'Actualizar el estado desde Progreso', 'FREQ-007', sameUser),
  route('post', '/users/:userId/library/buddy-reads', SERVICES, 'Actualizar las listas de buddy reads', 'FREQ-016', sameUser),
];

// Solo en la API dummy.
const devRoutes = [
  route('post', '/dev/events', 'Interna', 'Simula un evento entrante (user.deleted)', 'FREQ-025', { access: 'public' }),
];

module.exports = { routes, devRoutes };
