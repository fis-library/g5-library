// Validación del JWT de Auth, sin levantar Auth.
const http = require('node:http');
const { createPublicKey } = require('node:crypto');
const request = require('supertest');
const { USER_ID, OTHER_USER_ID, newKeys, sign } = require('../helpers/tokens');

const keys = newKeys();
const otherKeys = newKeys();
const now = () => Math.floor(Date.now() / 1000);

// La configuración se lee al cargar los módulos: cada caso los carga con su entorno.
const load = (env) => {
  const previous = { ...process.env };
  delete process.env.ENV;
  Object.assign(process.env, { JWT_PUBLIC_KEY: '', JWT_JWKS_URL: '', ...env });
  try {
    let loaded;
    jest.isolateModules(() => {
      loaded = { app: require('../../src/app'), ...require('../../src/middlewares/auth') };
    });
    return loaded;
  } finally {
    process.env = previous;
  }
};

const get = (app, token, path = '/books') => {
  const req = request(app).get(`/api/v1/library${path}`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

const expect401 = (res) => {
  expect(res.status).toBe(401);
  expect(res.body.code).toBe('UNAUTHORIZED');
  expect(res.headers['www-authenticate']).toBe('Bearer');
};

describe('con JWT_PUBLIC_KEY en producción', () => {
  const { app, authenticate } = load({ ENV: 'prod', JWT_PUBLIC_KEY: keys.publicKey });

  test('un token válido entra y el usuario es el sub', async () => {
    const token = sign(keys.privateKey, { roles: ['admin'] });
    expect((await get(app, token)).status).toBe(501);
    expect(await authenticate(`Bearer ${token}`)).toEqual({
      id: USER_ID,
      username: 'ana_lectora',
      roles: ['admin'],
    });
  });

  test('sin token', async () => expect401(await get(app)));

  test.each([
    ['caducado', { exp: now() - 60 }],
    ['otro iss', { iss: 'otro' }],
    ['otro aud', { aud: 'otro' }],
    ...['sub', 'username', 'roles', 'iss', 'aud', 'iat', 'exp'].map((c) => [`sin ${c}`, { [c]: undefined }]),
  ])('rechaza un token %s', async (_, changes) => {
    expect401(await get(app, sign(keys.privateKey, changes)));
  });

  test('admite 10 s de diferencia entre relojes', async () => {
    expect((await get(app, sign(keys.privateKey, { exp: now() - 5 }))).status).toBe(501);
  });

  test('rechaza la firma de otra clave', async () => {
    expect401(await get(app, sign(otherKeys.privateKey)));
  });

  test('rechaza un token manipulado', async () => {
    const [header, , signature] = sign(keys.privateKey).split('.');
    const [, payload] = sign(keys.privateKey, { sub: OTHER_USER_ID }).split('.');
    expect401(await get(app, `${header}.${payload}.${signature}`));
  });

  test('solo acepta RS256', async () => {
    expect401(await get(app, sign('x'.repeat(32), {}, { algorithm: 'HS256' })));
    expect401(await get(app, sign(keys.privateKey, {}, { algorithm: 'RS512' })));
    expect401(await get(app, sign('', {}, { algorithm: 'none' })));
  });

  test('rechaza el token dummy', async () => expect401(await get(app, `dummy-${USER_ID}`)));

  test('403 con el token de otro usuario', async () => {
    const path = `/users/${USER_ID}/books`;
    expect((await get(app, sign(keys.privateKey), path)).status).toBe(501);
    const res = await get(app, sign(keys.privateKey, { sub: OTHER_USER_ID }), path);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});

test('la clave puede ir en una sola línea con \\n', async () => {
  const { app } = load({ JWT_PUBLIC_KEY: keys.publicKey.replaceAll('\n', '\\n') });
  expect((await get(app, sign(keys.privateKey))).status).toBe(501);
});

describe('token dummy', () => {
  test.each(['local', 'ci'])('se acepta con ENV=%s', async (ENV) => {
    const { authenticate } = load({ ENV });
    expect(await authenticate(`Bearer dummy-${USER_ID}`)).toEqual({
      id: USER_ID,
      username: USER_ID,
      roles: ['user'],
    });
  });

  test.each([{ ENV: 'production' }, { ENV: '' }, { NODE_ENV: 'production' }])('se rechaza con %j', async (env) => {
    const { app } = load({ ...env, JWT_PUBLIC_KEY: keys.publicKey });
    expect401(await get(app, `dummy-${USER_ID}`));
  });

  test.each(['Bearer abc', 'Bearer dummy-', `Token dummy-${USER_ID}`, 'Bearer', 'Bearer a b'])(
    'rechaza "%s"',
    async (header) => {
      const { authenticate } = load({ ENV: 'local', JWT_PUBLIC_KEY: keys.publicKey });
      await expect(authenticate(header)).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    },
  );

  test('sin cabecera es anónimo', async () => {
    expect(await load({}).authenticate(undefined)).toBeNull();
  });
});

describe('con el JWKS de Auth', () => {
  const jwk = ({ publicKey }, kid) => ({
    ...createPublicKey(publicKey).export({ format: 'jwk' }),
    kid,
    use: 'sig',
    alg: 'RS256',
  });
  let server;
  let url;
  let calls;
  let status;

  beforeEach(async () => {
    calls = 0;
    status = 200;
    server = http.createServer((req, res) => {
      calls += 1;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ keys: [jwk(keys, 'k1')] }));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${server.address().port}/jwks.json`;
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  test('descarga las claves una sola vez, también con peticiones simultáneas', async () => {
    const { authenticate } = load({ JWT_JWKS_URL: url });
    const header = `Bearer ${sign(keys.privateKey, {}, { keyid: 'k1' })}`;
    const users = await Promise.all([authenticate(header), authenticate(header)]);
    expect(users.map((u) => u.id)).toEqual([USER_ID, USER_ID]);
    await authenticate(header);
    expect(calls).toBe(1);
  });

  test('un kid desconocido da 401 sin repetir la descarga', async () => {
    const { app } = load({ JWT_JWKS_URL: url });
    const token = sign(otherKeys.privateKey, {}, { keyid: 'k2' });
    expect401(await get(app, token));
    expect401(await get(app, token));
    expect(calls).toBe(1);
  });

  test('si Auth falla da 401 y se recupera después', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app } = load({ JWT_JWKS_URL: url });
    const token = sign(keys.privateKey, {}, { keyid: 'k1' });
    status = 500;
    expect401(await get(app, token));
    expect(warn).toHaveBeenCalledTimes(1);
    status = 200;
    expect((await get(app, token)).status).toBe(501);
  });
});
