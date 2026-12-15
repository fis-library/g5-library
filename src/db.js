const mongoose = require('mongoose');
const config = require('./config');

let pending = null;

// Conecta si hace falta y comprueba que MongoDB responde.
const ping = async () => {
  if (mongoose.connection.readyState !== 1) {
    pending ??= mongoose
      .connect(config.mongoUri, {
        dbName: config.mongoDbName,
        serverSelectionTimeoutMS: config.mongoTimeoutMs,
      })
      .finally(() => {
        pending = null;
      });
    await pending;
  }
  await mongoose.connection.db.admin().ping();
};

const close = () => mongoose.disconnect();

module.exports = { ping, close };
