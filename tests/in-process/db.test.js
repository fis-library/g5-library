// Conexión e índices. Necesita MongoDB: usa una base de datos propia y la borra al terminar.
process.env.MONGODB_DB_NAME = `buks_library_test_${process.pid}`;

const mongoose = require('mongoose');
const db = require('../../src/db');
const { Entry } = require('../../src/models');

const entry = (extra) => ({ userId: 'u_123', bookId: 'bk_0001', book: { title: 'Rayuela' }, ...extra });

const indexNames = async () => (await Entry.collection.indexes()).map((index) => index.name);

beforeAll(() => db.connect());

afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await db.close();
});

test('al conectar se crean los índices, y repetirlo no falla', async () => {
  const expected = ['_id_', 'userId_1_bookId_1', 'userId_1_createdAt_-1__id_-1'];
  expect(await indexNames()).toEqual(expected);
  await db.close();
  await db.connect();
  expect(await indexNames()).toEqual(expected);
});

test('un usuario no puede tener el mismo libro dos veces, ni con peticiones a la vez', async () => {
  const results = await Promise.allSettled([Entry.create(entry()), Entry.create(entry())]);
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  expect(results.find((r) => r.status === 'rejected').reason.code).toBe(11000);

  await Entry.create(entry({ userId: 'u_201' }));
  await Entry.create(entry({ bookId: 'bk_0002' }));
  expect(await Entry.countDocuments()).toBe(3);
});

test('si falla la creación de los índices, la siguiente llamada lo reintenta', async () => {
  await db.close();
  const createIndexes = jest.spyOn(Entry, 'createIndexes').mockRejectedValueOnce(new Error('fallo'));
  await expect(db.ping()).rejects.toThrow('fallo');
  await db.ping();
  expect(createIndexes).toHaveBeenCalledTimes(2);
});
