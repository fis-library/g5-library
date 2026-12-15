// Modelos de MongoDB (mongoose). Pendiente de implementar. Nombres de campo provisionales.
//
// - IREQ-001 Entry: userId, bookId, book (copia, IREQ-002), status (PENDING / READING / READ /
//   ABANDONED), owned, wishlist, formats (PHYSICAL / DIGITAL), createdAt, updatedAt.
//   Única por (userId, bookId). owned y wishlist son incompatibles.
// - IREQ-002 copia del libro (embebida): title, authors, cover, isbn.
// - IREQ-003 BookList: userId, name, type (CUSTOM / BUDDY_ACTIVE / BUDDY_FINISHED), entryIds.
//   Nombre único por usuario.
// - IREQ-004 Loan: userId, entryId, bookId, borrower, loanDate, dueDate, returnedDate, notes,
//   notificationId. El estado (activo, vencido o devuelto) se calcula con las fechas.
