// Todas las rutas aplican autenticación y permisos; las pendientes responden 501. No necesita MongoDB.
const request = require('supertest');
const app = require('../../src/app');
const { routes } = require('../../src/routes/definitions');

const VALUES = { userId: '675f1a2b3c4d5e6f7a8b9c0d', entryId: 'e_1', listId: 'l_1', loanId: 'p_1', bookId: 'bk_0001' };
const url = (path) => `/api/v1/library${path.replace(/:(\w+)/g, (_, name) => VALUES[name])}`;
const call = ({ method, path }, token) => {
  const req = request(app)[method](url(path));
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};
const name = (r) => [r.method.toUpperCase(), r.path, r];

describe.each(routes.map(name))('%s %s', (method, path, route) => {
  test('exige token', async () => {
    const res = await call(route);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });
});

test.each(routes.filter((r) => !r.handler).map(name))('%s %s responde 501', async (method, path, route) => {
  const res = await call(route, 'dummy-675f1a2b3c4d5e6f7a8b9c0d');
  expect(res.status).toBe(501);
  expect(res.body.code).toBe('NOT_IMPLEMENTED');
});

describe.each(routes.filter((r) => r.access === 'sameUser').map(name))('%s %s', (method, path, route) => {
  test('con el token de otro usuario responde 403', async () => {
    const res = await call(route, 'dummy-675f1a2b3c4d5e6f7a8b9c01');
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});

const loadAppWithDevEndpoints = (value) => {
  const prev = process.env.ENABLE_DEV_ENDPOINTS;
  process.env.ENABLE_DEV_ENDPOINTS = value;
  try {
    let isolatedApp;
    jest.isolateModules(() => {
      isolatedApp = require('../../src/app');
    });
    return isolatedApp;
  } finally {
    if (prev === undefined) delete process.env.ENABLE_DEV_ENDPOINTS;
    else process.env.ENABLE_DEV_ENDPOINTS = prev;
  }
};

test('/dev/events devuelve 404 con ENABLE_DEV_ENDPOINTS=false', async () => {
  const appDisabled = loadAppWithDevEndpoints('false');
  expect((await request(appDisabled).post('/api/v1/library/dev/events')).status).toBe(404);
});

test('/dev/events no pide token con ENABLE_DEV_ENDPOINTS=true', async () => {
  const appEnabled = loadAppWithDevEndpoints('true');
  expect((await request(appEnabled).post('/api/v1/library/dev/events')).status).toBe(501);
});
