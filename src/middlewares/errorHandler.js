const ApiError = require('../utils/apiError');

// MongoDB caído o inalcanzable.
const CONNECTION_ERRORS = [
  'MongooseServerSelectionError', 'MongoServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError',
  'MongoNotConnectedError', 'MongoTopologyClosedError', 'MongoPoolClearedError',
];

const notFound = () => {
  throw new ApiError(404, 'NOT_FOUND', 'No encontrado.');
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    if (err.status === 401) res.set('WWW-Authenticate', 'Bearer');
    return res.status(err.status).json({ code: err.code, message: err.message, ...err.extra });
  }
  if (CONNECTION_ERRORS.includes(err.name)) {
    console.error(`MongoDB no disponible: ${err.name}`);
    return res
      .status(503)
      .json({ code: 'DEPENDENCY_UNAVAILABLE', message: 'El servicio no está disponible. Inténtalo más tarde.' });
  }
  // Dos cambios a la vez sobre el mismo documento.
  if (err.name === 'VersionError') {
    return res.status(409).json({ code: 'CONFLICT', message: 'Ha cambiado mientras lo editabas. Vuelve a intentarlo.' });
  }
  // Errores de express.json() (cuerpo mal formado o demasiado grande).
  if (err.type && err.status < 500) {
    return res.status(err.status).json({ code: 'VALIDATION_ERROR', message: 'Datos no válidos.' });
  }
  console.error(err);
  return res.status(500).json({ code: 'ERROR', message: 'Error interno.' });
};

module.exports = { notFound, errorHandler };
