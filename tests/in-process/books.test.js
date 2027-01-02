// Rutas de libros, contra MongoDB.
const testDb = require('../helpers/testDb');
const { client } = require('../helpers/api');
const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/db');
const catalogue = require('../../src/clients/catalogue');
const events = require('../../src/utils/events');
const { Entry, COLLATION } = require('../../src/models');

const BASE = '/api/v1/library/books';
const id = (n) => `e${String(n).padStart(23, '0')}`;
const user = client(BASE, 'u_123');
const empty = client(BASE, 'u_203');
const titles = (res) => res.body.items.map((e) => e.book.title);
const fields = (res) => Object.keys(res.body.details.fields);

const entry = (n, userId, bookId, title, authors, extra) => ({
  _id: id(n),
  userId,
  bookId,
  book: { title, authors },
  createdAt: new Date(Date.UTC(2026, 10, n)),
  updatedAt: new Date(Date.UTC(2026, 10, n)),
  ...extra,
});
const ENTRIES = [
  entry(1, 'u_123', 'bk_0002', 'Don Quijote de la Mancha', ['Miguel de Cervantes'], { status: 'READING', owned: true }),
  entry(2, 'u_123', 'bk_0001', 'Cien años de soledad', ['Gabriel García Márquez'], { status: 'READ', owned: true }),
  entry(3, 'u_123', 'bk_0006', 'Pedro Páramo', ['Juan Rulfo'], { wishlist: true }),
  entry(4, 'u_123', 'bk_0005', 'La casa de los espíritus', ['Isabel Allende'], { status: 'READ' }),
  entry(5, 'u_123', 'bk_0008', 'Rayuela', ['Julio Cortázar'], { wishlist: true, formats: ['DIGITAL'] }),
  entry(21, 'u_201', 'bk_0001', 'Cien años de soledad', ['Gabriel García Márquez']),
];

let publish;

beforeAll(testDb.open);
afterAll(testDb.close);
beforeEach(async () => {
  await Entry.deleteMany({});
  await Entry.create(ENTRIES, { timestamps: false }); // Conserva las fechas de ENTRIES.
  publish = jest.spyOn(events, 'publish').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('GET /books', () => {
  test('devuelve solo los libros del usuario, los últimos primero', async () => {
    const res = await user.get();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 5, limit: 20, offset: 0 });
    expect(res.body.items.map((e) => e.id)).toEqual([5, 4, 3, 2, 1].map(id));
    expect(res.body.items.every((e) => e.userId === 'u_123')).toBe(true);
  });

  test('biblioteca vacía', async () => {
    expect((await empty.get()).body).toEqual({ items: [], total: 0, limit: 20, offset: 0 });
  });

  test.each([
    ['status=READING', 1],
    ['owned=true', 2],
    ['owned=false', 3],
    ['wishlist=true', 2],
    ['status=READ&owned=true', 1],
    ['status=READ&wishlist=true', 0],
  ])('filtra por %s', async (query, total) => {
    expect((await user.get(`?${query}`)).body.total).toBe(total);
  });

  test.each([
    ['cortazar', ['Rayuela']],
    ['PÁRAMO', ['Pedro Páramo']],
    ['quijote', ['Don Quijote de la Mancha']],
    ['.*', []],
  ])('busca «%s» sin distinguir mayúsculas ni tildes', async (q, expected) => {
    expect(titles(await user.get(`?q=${encodeURIComponent(q)}`))).toEqual(expected);
  });

  test('ordena por título', async () => {
    const asc = titles(await user.get('?sort=title'));
    expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b, 'es')));
    expect(titles(await user.get('?sort=-title'))).toEqual([...asc].reverse());
  });

  test('pagina sin repetir ni perder libros', async () => {
    const pages = await Promise.all([0, 2, 4, 6].map((offset) => user.get(`?limit=2&offset=${offset}`)));
    expect(pages.map((p) => p.body.items.length)).toEqual([2, 2, 1, 0]);
    expect(pages.every((p) => p.body.total === 5)).toBe(true);
    expect(new Set(pages.flatMap((p) => p.body.items.map((e) => e.id))).size).toBe(5);
  });

  test('ver la biblioteca lee solo los libros que devuelve, no toda la colección', async () => {
    await Entry.insertMany(Array.from({ length: 50 }, (_, i) => entry(100 + i, 'u_300', `b_${i}`, 'Otro', [])));
    const { executionStats } = await Entry.find({ userId: 'u_123' })
      .sort({ createdAt: -1, _id: -1 }).collation(COLLATION).limit(2).explain('executionStats');
    expect(executionStats.totalDocsExamined).toBe(2);
  });

  test.each(['status=read', 'owned=si', 'wishlist=1', 'sort=author', 'limit=0', 'limit=101', 'limit=a', 'offset=-1', 'q=a&q=b', 'q=%00'])(
    'rechaza ?%s',
    async (query) => {
      const res = await user.get(`?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(fields(res)).toEqual([query.split('=')[0]]);
    },
  );
});

describe('POST /books', () => {
  test('añade un libro del catálogo con sus datos', async () => {
    const res = await empty.post('', { bookId: 'bk_0004', status: 'READING', owned: true, formats: ['PHYSICAL'] });
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`${BASE}/${res.body.id}`);
    expect(res.body).toMatchObject({
      userId: 'u_203',
      bookId: 'bk_0004',
      book: { title: 'Crónica de una muerte anunciada', authors: ['Gabriel García Márquez'], isbn: '9780801315893' },
      status: 'READING',
      owned: true,
      wishlist: false,
      formats: ['PHYSICAL'],
    });
    expect((await empty.get(`/${res.body.id}`)).body).toEqual(res.body);
  });

  test('sin más datos, queda pendiente y no publica ningún evento', async () => {
    const res = await empty.post('', { bookId: 'bk_0001' });
    expect(res.body).toMatchObject({ status: 'PENDING', owned: false, wishlist: false, formats: [] });
    expect(publish).not.toHaveBeenCalled();
  });

  test.each(['READING', 'READ', 'ABANDONED'])('al añadirlo ya en %s, publica el estado sin fecha', async (status) => {
    expect((await empty.post('', { bookId: 'bk_0001', status })).status).toBe(201);
    expect(publish.mock.calls).toEqual([
      ['library.book.status_changed', { userId: 'u_203', bookId: 'bk_0001', previousStatus: null, status, completedAt: null }],
    ]);
  });

  test('ignora los espacios alrededor de bookId', async () => {
    const res = await empty.post('', { bookId: '  bk_0001  ' });
    expect(res.status).toBe(201);
    expect(res.body.bookId).toBe('bk_0001');
  });

  test.each(['978-84-397-1108-7', '8439711085'])('añade por ISBN: %s', async (isbn) => {
    const res = await empty.post('', { isbn });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ bookId: 'bk_0001', book: { isbn: '9788439711087' } });
  });

  test.each([{ bookId: 'bk_9999' }, { isbn: '9780132350884' }])('422 si no está en el catálogo: %j', async (body) => {
    const res = await empty.post('', body);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('BOOK_NOT_FOUND');
    expect((await empty.get()).body.total).toBe(0);
  });

  test.each([{ bookId: 'bk_0001' }, { isbn: '9788439711087' }])('409 si ya está: %j', async (body) => {
    const res = await user.post('', body);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ENTRY_ALREADY_EXISTS');
  });

  test('dos altas a la vez del mismo libro crean solo una', async () => {
    const results = await Promise.all([1, 2].map(() => empty.post('', { bookId: 'bk_0001' })));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await empty.get()).body.total).toBe(1);
  });

  test.each([
    ['bookId', {}],
    ['bookId', { bookId: 'bk_0001', isbn: '9788439711087' }],
    ['bookId', { bookId: { $ne: null } }],
    ['isbn', { isbn: '9788439711088' }],
    ['isbn', { isbn: 9788439711087 }],
    ['status', { bookId: 'bk_0001', status: 'leido' }],
    ['owned', { bookId: 'bk_0001', owned: 'true' }],
    ['wishlist', { bookId: 'bk_0001', owned: true, wishlist: true }],
    ['formats', { bookId: 'bk_0001', formats: ['DIGITAL', 'DIGITAL'] }],
    ['userId', { bookId: 'bk_0001', userId: 'u_201' }],
  ])('400 en %s: %j', async (field, body) => {
    const res = await empty.post('', body);
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual([field]);
  });

  test('400 sin cuerpo o si no es un objeto', async () => {
    expect((await empty.post()).status).toBe(400);
    expect((await empty.post('', [])).status).toBe(400);
  });
});

describe('GET /books/:entryId', () => {
  test('devuelve el libro', async () => {
    const res = await user.get(`/${id(1)}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: id(1), bookId: 'bk_0002', status: 'READING' });
    expect(res.body).not.toHaveProperty('_id');
    expect(res.body).not.toHaveProperty('__v');
  });
});

describe.each([
  ['get', undefined],
  ['put', { status: 'READ' }],
  ['delete', undefined],
])('%s /books/:entryId', (method, body) => {
  test.each([
    ['no existe', id(999)],
    ['no es un id', 'e_1'],
    ['es de otro usuario', id(21)],
  ])('404 si %s', async (_, path) => {
    const before = await Entry.countDocuments();
    const res = await user[method](`/${path}`, body);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ENTRY_NOT_FOUND');
    expect(await Entry.countDocuments()).toBe(before);
  });
});

describe('PUT /books/:entryId', () => {
  test('sustituye los campos editables y conserva el resto', async () => {
    const before = (await user.get(`/${id(5)}`)).body;
    const res = await user.put(`/${id(5)}`, { status: 'READING', owned: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'READING', owned: true, wishlist: false, formats: [] });
    expect(res.body).toMatchObject({ id: before.id, bookId: before.bookId, book: before.book, createdAt: before.createdAt });
    expect(res.body.updatedAt > before.updatedAt).toBe(true);
    expect((await user.get(`/${id(5)}`)).body).toEqual(res.body);
  });

  test('publica el evento solo si cambia el estado', async () => {
    await user.put(`/${id(5)}`, { status: 'PENDING' });
    expect(publish).not.toHaveBeenCalled();
    const read = await user.put(`/${id(5)}`, { status: 'READ' });
    await user.put(`/${id(5)}`, { status: 'ABANDONED' });
    const data = { userId: 'u_123', bookId: 'bk_0008' };
    expect(publish.mock.calls).toEqual([
      [
        'library.book.status_changed',
        { ...data, previousStatus: 'PENDING', status: 'READ', completedAt: read.body.updatedAt },
      ],
      ['library.book.status_changed', { ...data, previousStatus: 'READ', status: 'ABANDONED', completedAt: null }],
    ]);
  });

  test('dos ediciones a la vez: una se guarda y la otra recibe 409', async () => {
    // Ninguna guarda hasta que las dos han leído: así parten siempre de la misma versión.
    const save = Entry.prototype.save;
    let release;
    const bothRead = new Promise((resolve) => { release = resolve; });
    let waiting = 0;
    jest.spyOn(Entry.prototype, 'save').mockImplementation(async function saveTogether() {
      waiting += 1;
      if (waiting === 2) release();
      await bothRead;
      return save.call(this);
    });
    const results = await Promise.all([
      user.put(`/${id(4)}`, { status: 'READING', owned: true }),
      user.put(`/${id(4)}`, { status: 'READING', wishlist: true }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409).body.code).toBe('CONFLICT');
    const saved = await Entry.findById(id(4));
    expect(saved.owned && saved.wishlist).toBe(false);
    expect(publish).toHaveBeenCalledTimes(1);
  });

  test('404 si se quita mientras se edita', async () => {
    const save = Entry.prototype.save;
    jest.spyOn(Entry.prototype, 'save').mockImplementation(async function saveAfterDelete() {
      await Entry.collection.deleteOne({ _id: this._id });
      return save.call(this);
    });
    const res = await user.put(`/${id(1)}`, { status: 'READ' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ENTRY_NOT_FOUND');
    expect(publish).not.toHaveBeenCalled();
  });

  test.each([
    ['status', {}],
    ['status', { status: null }],
    ['wishlist', { status: 'READ', owned: true, wishlist: true }],
    ['bookId', { status: 'READ', bookId: 'bk_0001' }],
  ])('400 en %s: %j', async (field, body) => {
    const res = await user.put(`/${id(1)}`, body);
    expect(res.status).toBe(400);
    expect(fields(res)).toEqual([field]);
  });
});

describe('DELETE /books/:entryId', () => {
  test('quita solo ese libro', async () => {
    const res = await user.delete(`/${id(2)}`);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect((await user.get(`/${id(2)}`)).status).toBe(404);
    expect((await user.get()).body.total).toBe(4);
    expect((await user.delete(`/${id(2)}`)).status).toBe(404);
  });

  test('404 si otra petición lo quita a la vez', async () => {
    const { deleteOne } = Entry.prototype;
    jest.spyOn(Entry.prototype, 'deleteOne').mockImplementation(async function deleteAfterDelete() {
      await Entry.collection.deleteOne({ _id: this._id });
      return deleteOne.call(this);
    });
    const res = await user.delete(`/${id(2)}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('ENTRY_NOT_FOUND');
  });
});

describe('fallos', () => {
  const failWith = (name) => Object.assign(new Error('fallo'), { name });

  test.each(['MongooseServerSelectionError', 'MongoNetworkTimeoutError'])('503 si MongoDB no responde: %s', async (name) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(db, 'connect').mockRejectedValue(failWith(name));
    const res = await user.get();
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DEPENDENCY_UNAVAILABLE');
  });

  test('500 sin detalles ante un error inesperado', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(catalogue, 'getBook').mockRejectedValue(new Error('secreto'));
    const res = await empty.post('', { bookId: 'bk_0001' });
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secreto');
  });
});

test('OpenAPI documenta las rutas de libros', async () => {
  const { paths, components } = (await request(app).get('/api/v1/library/openapi.json')).body;
  expect(Object.keys(paths['/books'].post.responses)).toEqual(['201', '400', '401', '409', '422', '503']);
  expect(paths['/books'].get.parameters.map((p) => p.name)).toEqual(
    ['status', 'owned', 'wishlist', 'q', 'sort', 'limit', 'offset'],
  );
  const refs = JSON.stringify(paths).match(/#\/components\/schemas\/\w+/g).map((ref) => ref.split('/').pop());
  for (const ref of refs) expect(components.schemas).toHaveProperty(ref);
});
