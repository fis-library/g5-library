// Peticiones a la aplicación en nombre de un usuario de prueba. Cargar después de testDb.
const request = require('supertest');
const app = require('../../src/app');

const client = (base, userId, headers = {}) => {
  const send = (method) => (path = '', body) => {
    const req = request(app)[method](base + path).set({ Authorization: `Bearer dummy-${userId}`, ...headers });
    return body === undefined ? req : req.send(body);
  };
  return { get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
};

module.exports = { client };
