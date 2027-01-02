// Libro en la biblioteca de un usuario (IREQ-001).
const { Schema, model } = require('mongoose');
const { schemaOptions, requiredText, uniqueItems } = require('./common');

const READING_STATUSES = ['PENDING', 'READING', 'READ', 'ABANDONED'];
const FORMATS = ['PHYSICAL', 'DIGITAL'];

// Orden alfabético español. MongoDB solo usa un índice si la consulta y el índice tienen la misma collation.
const COLLATION = { locale: 'es' };

// Copia de los datos del catálogo (IREQ-002): permite ver la biblioteca aunque Catálogo no responda.
const bookSnapshotSchema = new Schema(
  {
    title: requiredText(500),
    authors: { type: [String], default: [] },
    isbn: { type: String, default: null, match: [/^\d{13}$/, 'isbn debe ser un ISBN-13 sin guiones.'] },
    coverUrl: { type: String, default: null },
  },
  { _id: false },
);

const entrySchema = new Schema(
  {
    userId: requiredText(),
    bookId: requiredText(),
    book: { type: bookSnapshotSchema, required: true },
    status: { type: String, enum: READING_STATUSES, default: 'PENDING' },
    owned: { type: Boolean, default: false },
    wishlist: { type: Boolean, default: false },
    formats: { type: [{ type: String, enum: FORMATS }], default: [], validate: uniqueItems },
  },
  schemaOptions,
);

entrySchema.pre('validate', function checkOwnership() {
  if (this.owned && this.wishlist) {
    this.invalidate('wishlist', 'Un libro no puede estar a la vez en «lo tengo» y en la wishlist.');
  }
});

entrySchema.index({ userId: 1, bookId: 1 }, { unique: true });
// Para ver la biblioteca: localiza los libros del usuario y los da ya ordenados por fecha de alta.
entrySchema.index({ userId: 1, createdAt: -1, _id: -1 }, { collation: COLLATION });

module.exports = { Entry: model('Entry', entrySchema), READING_STATUSES, FORMATS, COLLATION };
