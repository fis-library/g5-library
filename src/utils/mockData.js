// Datos fijos que simulan Autenticación (G1) mientras no hablamos con él.
const users = require('../data/users.json');

const byId = (items) => new Map(items.map((item) => [item.id, item]));
const userIndex = byId(users);

module.exports = {
  getUser: (id) => userIndex.get(id) ?? null,
};
