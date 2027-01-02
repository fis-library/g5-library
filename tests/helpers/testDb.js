// Base de datos propia de cada proceso de pruebas, que se borra al terminar. Hay que cargarlo antes
// que cualquier módulo de src/.
process.env.MONGODB_DB_NAME = `buks_library_test_${process.pid}`;

const mongoose = require('mongoose');
const db = require('../../src/db');
const { createIndexes } = require('../../src/models');

const open = async () => {
  await db.connect();
  await mongoose.connection.dropDatabase();
  await createIndexes();
};

const close = async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await db.close();
};

module.exports = { open, close };
