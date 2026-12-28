// Autenticación: "Authorization: Bearer <JWT de Auth>".
// Contrato: infrastructure/conventions.md (punto 4) y jwt-guide.md del repositorio docs.
const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/apiError');
const { getKey } = require('../utils/jwtKeys');

const DUMMY_PREFIX = 'dummy-';

const VERIFY_OPTIONS = {
  algorithms: ['RS256'], // Fijo: nunca el que diga la cabecera del token.
  issuer: 'buks-auth',
  audience: 'buks',
  clockTolerance: 10,
};

const unauthorized = (message) => new ApiError(401, 'UNAUTHORIZED', message);

const verify = async (token) => {
  const kid = jwt.decode(token, { complete: true })?.header.kid;
  const claims = jwt.verify(token, await getKey(kid), VERIFY_OPTIONS);
  const { sub, username, roles, iat, exp } = claims;
  if (!sub || !username || !Array.isArray(roles) || !iat || !exp) throw new Error('Faltan claims');
  return { id: sub, username, roles };
};

// Devuelve null si no hay cabecera y lanza 401 si el token no es válido.
const authenticate = async (header) => {
  if (!header) return null;
  const [scheme, token, ...rest] = header.trim().split(/\s+/);
  if (scheme !== 'Bearer' || !token || rest.length > 0) {
    throw unauthorized('Cabecera Authorization no válida.');
  }
  // Token de prueba "dummy-<userId>", solo fuera de producción.
  if (config.allowDummyToken && token.startsWith(DUMMY_PREFIX) && token.length > DUMMY_PREFIX.length) {
    const id = token.slice(DUMMY_PREFIX.length);
    return { id, username: id, roles: ['user'] };
  }
  try {
    return await verify(token);
  } catch {
    throw unauthorized('El token no es válido o ha caducado.');
  }
};

const requireUser = async (req, res, next) => {
  req.user = await authenticate(req.get('authorization'));
  if (!req.user) throw unauthorized('Necesitas iniciar sesión.');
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
