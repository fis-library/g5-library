// Autenticación dummy: "Authorization: Bearer dummy-<userId>".
// Más adelante: validar el JWT con la clave pública de Autenticación.
const ApiError = require('../utils/apiError');
const { getUser } = require('../utils/mockData');

const PREFIX = 'dummy-';

const unauthenticated = (message) => new ApiError(401, 'UNAUTHENTICATED', message);

// Devuelve null si no hay cabecera y lanza 401 si está mal formada.
const authenticate = (header) => {
  if (!header) return null;
  const [keyword, token, ...rest] = header.trim().split(/\s+/);
  if (keyword !== 'Bearer' || !token || rest.length > 0) {
    throw unauthenticated('Cabecera Authorization no válida.');
  }
  if (!token.startsWith(PREFIX) || token.length === PREFIX.length) {
    throw unauthenticated('Token no válido. Formato: Bearer dummy-<userId>.');
  }
  const id = token.slice(PREFIX.length);
  return { id, alias: getUser(id)?.alias ?? id };
};

const requireUser = (req, res, next) => {
  req.user = authenticate(req.get('authorization'));
  if (!req.user) throw unauthenticated('Necesitas iniciar sesión.');
  next();
};

// En /users/{userId}/... otro micro reenvía el token de ese usuario.
const requireSameUser = (req, res, next) => {
  if (req.params.userId !== req.user.id) {
    throw new ApiError(403, 'FORBIDDEN', 'El token es de otro usuario.');
  }
  next();
};

module.exports = { authenticate, requireUser, requireSameUser };
