const { Router } = require('express');
const db = require('../db');
const ApiError = require('../utils/apiError');
const { requireUser, requireSameUser } = require('../middlewares/auth');

const GUARDS = {
  public: [],
  user: [requireUser],
  sameUser: [requireUser, requireSameUser],
};

const stub = (summary) => () => {
  throw new ApiError(501, 'NOT_IMPLEMENTED', `${summary}: pendiente de implementar.`);
};

const methodNotAllowed = (allowed) => (req, res) => {
  res.set('Allow', allowed);
  throw new ApiError(405, 'METHOD_NOT_ALLOWED', `Método ${req.method} no permitido.`);
};

// Conecta con MongoDB si aún no lo está; si no puede, el gestor de errores responde 503.
const requireDb = async (req, res, next) => {
  await db.connect();
  next();
};

const buildRouter = (definitions) => {
  const router = Router({ strict: true });

  router.get('/health', (req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (req, res) => {
    try {
      await db.ping();
    } catch (err) {
      throw new ApiError(503, 'DEPENDENCY_UNAVAILABLE', `MongoDB no responde: ${err.name}`);
    }
    res.json({ status: 'ready', database: 'ok' });
  });

  const byPath = Map.groupBy(definitions, (d) => d.path);
  for (const [path, group] of byPath) {
    const chain = router.route(path);
    for (const d of group) {
      chain[d.method](...GUARDS[d.access], ...(d.handler ? [requireDb, d.handler] : [stub(d.summary)]));
    }
    chain.all(methodNotAllowed(group.map((d) => d.method.toUpperCase()).join(', ')));
  }
  return router;
};

module.exports = buildRouter;
