// Los valores que cambian entre entornos salen de variables de entorno (o de .env).
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '..', '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const bool = (name, fallback) =>
  ['1', 'true', 'yes', 'on'].includes((process.env[name] ?? String(fallback)).trim().toLowerCase());

// local | ci | prod. La imagen lleva NODE_ENV=production: si allí falta ENV, se asume prod.
const env = process.env.ENV ?? (process.env.NODE_ENV === 'production' ? 'prod' : 'local');

module.exports = {
  serviceName: 'library',
  port: Number(process.env.PORT) || 8000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/',
  mongoDbName: process.env.MONGODB_DB_NAME || 'buks_library',
  mongoTimeoutMs: Number(process.env.MONGODB_TIMEOUT_MS) || 2000,
  mongoSocketTimeoutMs: 5000, // Con el reintento del driver, sigue por debajo de los 15 s del gateway.
  // Clave pública de Auth en PEM (admite \n en una sola línea). Vacía: se usa el JWKS.
  jwtPublicKey: (process.env.JWT_PUBLIC_KEY ?? '').replaceAll('\\n', '\n').trim(),
  jwtJwksUrl: process.env.JWT_JWKS_URL || 'http://localhost:8000/api/v1/authentication/.well-known/jwks.json',
  // Token de prueba "dummy-<userId>": nunca en producción.
  allowDummyToken: ['local', 'ci'].includes(env),
  // Rutas /dev/* para simular eventos entrantes. Desactivadas por defecto (poner ENABLE_DEV_ENDPOINTS=true en local si hace falta).
  enableDevEndpoints: bool('ENABLE_DEV_ENDPOINTS', false),
};
