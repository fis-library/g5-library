const ApiError = require('../utils/apiError');

const notFound = () => {
  throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    if (err.status === 401) res.set('WWW-Authenticate', 'Bearer');
    return res.status(err.status).json({ code: err.code, message: err.message, ...err.extra });
  }
  // Errores de express.json() (cuerpo mal formado o demasiado grande).
  if (err.type && err.status < 500) {
    return res.status(err.status).json({ code: 'VALIDATION_ERROR', message: 'Datos no válidos.' });
  }
  console.error(err);
  return res.status(500).json({ code: 'ERROR', message: 'Error interno.' });
};

module.exports = { notFound, errorHandler };
