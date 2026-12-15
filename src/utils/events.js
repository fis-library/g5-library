// Pub/Sub simulado: el evento se escribe en consola.
// Pendiente: guardarlo en una colección outbox y publicarlo con el patrón transactional outbox.
const { randomUUID } = require('node:crypto');
const config = require('../config');

const publish = (type, data) => {
  const event = {
    id: `ev_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
    type,
    source: config.serviceName,
    occurredAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    data,
  };
  console.log(`[INFO] events: publish ${JSON.stringify(event)}`);
  return event;
};

module.exports = { publish };
