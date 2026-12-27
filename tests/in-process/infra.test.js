const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/db');
const { authenticate } = require('../../src/middlewares/auth');
const { getPlan } = require('../../src/utils/plans');

const withHeader = (value) => ({ get: () => value });

afterEach(() => jest.restoreAllMocks());

describe('rutas internas', () => {
  test('health', async () => {
    const res = await request(app).get('/api/v1/library/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('ready con MongoDB', async () => {
    jest.spyOn(db, 'ping').mockResolvedValue();
    expect((await request(app).get('/api/v1/library/ready')).status).toBe(200);
  });

  test('ready sin MongoDB', async () => {
    jest.spyOn(db, 'ping').mockRejectedValue(new Error('caído'));
    const res = await request(app).get('/api/v1/library/ready');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DEPENDENCY_UNAVAILABLE');
  });

  test('esquema OpenAPI y Swagger', async () => {
    const schema = await request(app).get('/api/v1/library/openapi.json');
    expect(schema.body.paths['/books/{entryId}']).toHaveProperty('delete');
    expect((await request(app).get('/api/v1/library/docs/')).status).toBe(200);
  });
});

describe('token dummy', () => {
  test('sin cabecera es anónimo', () => {
    expect(authenticate(undefined)).toBeNull();
  });

  test('alias de usuario conocido y desconocido', () => {
    expect(authenticate('Bearer dummy-u_123')).toEqual({ id: 'u_123', alias: 'lector_34' });
    expect(authenticate('Bearer dummy-u_999').alias).toBe('u_999');
  });

  test.each(['Bearer abc', 'Bearer dummy-', 'Token dummy-u_123', 'Bearer'])('rechaza "%s"', (header) => {
    expect(() => authenticate(header)).toThrow(expect.objectContaining({ status: 401 }));
  });
});

describe('plan', () => {
  test('BASIC por defecto y sin distinguir mayúsculas', () => {
    expect(getPlan(withHeader(undefined))).toBe('BASIC');
    expect(getPlan(withHeader('advanced'))).toBe('ADVANCED');
  });

  test('plan desconocido', () => {
    expect(() => getPlan(withHeader('GOLD'))).toThrow(expect.objectContaining({ code: 'VALIDATION_ERROR' }));
  });
});

describe('errores', () => {
  test('ruta inexistente y barra final', async () => {
    expect((await request(app).get('/api/v1/nada')).body.code).toBe('NOT_FOUND');
    expect((await request(app).get('/api/v1/library/books/')).status).toBe(404);
  });

  test('método no permitido', async () => {
    const res = await request(app).patch('/api/v1/library/books');
    expect(res.status).toBe(405);
    expect(res.headers.allow).toBe('GET, POST');
  });

  test('JSON mal formado', async () => {
    const res = await request(app)
      .post('/api/v1/library/books')
      .set('Content-Type', 'application/json')
      .send('{');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
