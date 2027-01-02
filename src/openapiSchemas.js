// Esquemas y parámetros del documento OpenAPI.
const { READING_STATUSES, FORMATS } = require('./models');
const { SORTS, BOOK_ID_MAX } = require('./validators/books');
const { DEFAULT_LIMIT, MAX_LIMIT } = require('./utils/pagination');

const text = { type: 'string' };
const nullableText = { type: 'string', nullable: true };
const dateTime = { type: 'string', format: 'date-time' };
const flag = { type: 'boolean', default: false };

const editable = {
  status: { type: 'string', enum: READING_STATUSES, default: 'PENDING' },
  owned: { ...flag, description: 'Lo tengo. Incompatible con wishlist.' },
  wishlist: flag,
  formats: { type: 'array', uniqueItems: true, items: { type: 'string', enum: FORMATS }, default: [] },
};

const pageOf = (name) => ({
  type: 'object',
  properties: {
    items: { type: 'array', items: { $ref: `#/components/schemas/${name}` } },
    total: { type: 'integer' },
    limit: { type: 'integer' },
    offset: { type: 'integer' },
  },
});

const schemas = {
  Error: {
    type: 'object',
    required: ['code', 'message'],
    properties: {
      code: text,
      message: text,
      details: { type: 'object', description: 'En los errores de validación, `fields` con un mensaje por campo.' },
    },
  },
  Entry: {
    type: 'object',
    properties: {
      id: text,
      userId: text,
      bookId: { ...text, description: 'Id del libro en Catálogo' },
      book: {
        type: 'object',
        description: 'Copia de los datos del catálogo',
        properties: { title: text, authors: { type: 'array', items: text }, isbn: nullableText, coverUrl: nullableText },
      },
      ...editable,
      createdAt: dateTime,
      updatedAt: dateTime,
    },
  },
  EntryPage: pageOf('Entry'),
  NewEntry: {
    type: 'object',
    description: 'Con `bookId` (libro del catálogo) o con `isbn`, solo uno de los dos.',
    properties: { bookId: { ...text, maxLength: BOOK_ID_MAX }, isbn: { ...text, description: 'ISBN-10 o ISBN-13' }, ...editable },
    oneOf: [{ required: ['bookId'] }, { required: ['isbn'] }],
    example: { bookId: 'bk_0004', status: 'READING', owned: true, formats: ['PHYSICAL'] },
  },
  EntryUpdate: {
    type: 'object',
    description: 'Sustituye todos los campos editables: los omitidos vuelven a su valor por defecto.',
    required: ['status'],
    properties: editable,
    example: { status: 'READ', owned: true, wishlist: false, formats: ['PHYSICAL'] },
  },
};

const query = (name, schema, description) => ({ name, in: 'query', schema, description });

const entryParams = [
  query('status', { type: 'string', enum: READING_STATUSES }),
  query('owned', { type: 'boolean' }),
  query('wishlist', { type: 'boolean' }),
  query('q', text, 'Busca en título y autores, sin distinguir mayúsculas ni tildes'),
  query('sort', { type: 'string', enum: SORTS, default: '-createdAt' }),
  query('limit', { type: 'integer', minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT }),
  query('offset', { type: 'integer', minimum: 0, default: 0 }),
];

module.exports = { schemas, entryParams };
