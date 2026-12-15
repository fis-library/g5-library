// Los valores que cambian entre entornos salen de variables de entorno (o de .env).
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '..', '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const bool = (name, fallback) =>
  ['1', 'true', 'yes', 'on'].includes((process.env[name] ?? String(fallback)).trim().toLowerCase());

module.exports = {
  serviceName: 'library',
  port: Number(process.env.PORT) || 8012,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/',
  mongoDbName: process.env.MONGODB_DB_NAME || 'library_db',
  mongoTimeoutMs: Number(process.env.MONGODB_TIMEOUT_MS) || 2000,
  // Rutas /dev/* para simular eventos entrantes. Solo para la API dummy.
  enableDevEndpoints: bool('ENABLE_DEV_ENDPOINTS', true),
};
