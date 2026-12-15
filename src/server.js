const app = require('./app');
const config = require('./config');
const db = require('./db');

const server = app.listen(config.port, () => {
  console.log(`g5-library escuchando en el puerto ${config.port}`);
  db.ping().catch((err) => console.warn(`MongoDB no disponible: ${err.name}`));
});

// Apagado ordenado (factor IX).
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => db.close().finally(() => process.exit(0)));
  });
}
