const os = require('node:os');
const mongoose = require('mongoose');
const config = require('./config');
const { createIndexes } = require('./models');

let pending = null;
let indexesReady = false;

const open = async () => {
  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
    serverSelectionTimeoutMS: config.mongoTimeoutMs,
    // Sin estos dos límites, una petición espera sin fin si MongoDB se cuelga con la conexión abierta.
    connectTimeoutMS: config.mongoTimeoutMs,
    socketTimeoutMS: config.mongoSocketTimeoutMs,
    // El driver lo carga con import(), que Jest no admite: sin esto fallan las pruebas con MongoDB.
    runtimeAdapters: { os },
  });
  // De los índices únicos depende que no haya duplicados. Si ya existen, MongoDB no hace nada.
  await createIndexes();
  indexesReady = true;
};

// Conecta si hace falta. Si falla la conexión o la creación de los índices, la siguiente llamada lo reintenta.
const connect = async () => {
  if (mongoose.connection.readyState === 1 && indexesReady) return;
  pending ??= open().finally(() => {
    pending = null;
  });
  await pending;
};

// Comprueba que MongoDB responde.
const ping = async () => {
  await connect();
  await mongoose.connection.db.admin().ping();
};

const close = async () => {
  indexesReady = false;
  await mongoose.disconnect();
};

module.exports = { connect, ping, close };
