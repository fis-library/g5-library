// Pub/Sub simulado: el evento se escribe en consola, con el sobre común de broker.md (repositorio docs).
// Pendiente: guardarlo en una colección outbox y publicarlo con el patrón transactional outbox.
const { randomUUID } = require('node:crypto');
const config = require('../config');

const publish = (type, data) => {
  const event = {
    id: randomUUID(), // Los consumidores lo usan para ignorar repetidos; Notificaciones exige un UUID.
    type,
    source: config.serviceName,
    occurredAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    data,
  };
  console.log(`[INFO] events: publish ${JSON.stringify(event)}`);
  return event;
};

module.exports = { publish };
