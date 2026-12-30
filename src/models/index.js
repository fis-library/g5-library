// Modelos de MongoDB (mongoose). Validan cada documento por separado: lo que depende de otros (límites
// del plan, no quitar un libro prestado) va en los servicios.
// Para modificar, usad documento + save(): updateOne y similares se saltan las validaciones.
//
// Pendientes (nombres de campo provisionales):
// - IREQ-003 BookList: userId, name, type (CUSTOM / BUDDY_ACTIVE / BUDDY_FINISHED), entryIds.
//   Nombre único por usuario.
// - IREQ-004 Loan: userId, entryId, bookId, borrower, loanDate, dueDate, returnedDate, notes,
//   notificationId. El estado (activo, vencido o devuelto) se calcula con las fechas.
const entry = require('./entry');

// Lo llama db.js al conectar. Añadid aquí cada modelo nuevo.
const createIndexes = () => Promise.all([entry.Entry].map((Model) => Model.createIndexes()));

module.exports = { ...entry, createIndexes };
