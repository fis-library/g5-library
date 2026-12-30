const ApiError = require('../utils/apiError');

const isText = (value, maxLength) =>
  typeof value === 'string' && value.trim() !== '' && value.length <= maxLength;

// 400 con un mensaje por campo, si hay alguno.
const throwIfErrors = (errors) => {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Datos no válidos.', { details: { fields: errors } });
  }
};

// Comprueba que el cuerpo es un objeto JSON y señala los campos que sobran.
const checkBody = (body, allowed) => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'El cuerpo debe ser un objeto JSON.');
  }
  const extra = Object.keys(body).filter((key) => !allowed.includes(key));
  return Object.fromEntries(extra.map((key) => [key, 'Campo no permitido.']));
};

module.exports = { isText, throwIfErrors, checkBody };
