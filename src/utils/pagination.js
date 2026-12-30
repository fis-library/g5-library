// ?limit=20&offset=0 -> { items, total, limit, offset }
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const isIntegerText = (value) => typeof value === 'string' && /^\d{1,9}$/.test(value);

// Añade a "errors" los parámetros que no son válidos.
const parsePage = ({ limit = String(DEFAULT_LIMIT), offset = '0' }, errors) => {
  if (!isIntegerText(limit) || Number(limit) < 1 || Number(limit) > MAX_LIMIT) {
    errors.limit = `Debe ser un entero entre 1 y ${MAX_LIMIT}.`;
  }
  if (!isIntegerText(offset)) errors.offset = 'Debe ser un entero mayor o igual que 0.';
  return { limit: Number(limit), offset: Number(offset) };
};

module.exports = { parsePage, DEFAULT_LIMIT, MAX_LIMIT };
