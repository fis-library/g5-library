// Validaciones de los modelos. No necesitan MongoDB.
const { Entry } = require('../../src/models');

const entry = (extra) => new Entry({ userId: 'u_123', bookId: 'bk_0001', book: { title: 'Rayuela' }, ...extra });

const errorFields = (doc) => doc.validate().then(() => [], (err) => Object.keys(err.errors));

describe('Entry', () => {
  test('valores por defecto', async () => {
    const doc = entry();
    await doc.validate();
    expect(doc.toJSON()).toEqual({
      id: doc.id,
      userId: 'u_123',
      bookId: 'bk_0001',
      book: { title: 'Rayuela', authors: [], isbn: null, coverUrl: null },
      status: 'PENDING',
      owned: false,
      wishlist: false,
      formats: [],
    });
  });

  test('acepta un libro completo', async () => {
    const doc = entry({
      bookId: '6761b2c4e8a9f0123456789a',
      book: {
        title: 'Cien años de soledad',
        authors: ['Gabriel García Márquez'],
        isbn: '9788437604947',
        coverUrl: 'https://covers.openlibrary.org/b/isbn/9788437604947-M.jpg',
      },
      owned: true,
      formats: ['PHYSICAL', 'DIGITAL'],
    });
    expect(await errorFields(doc)).toEqual([]);
  });

  test.each(['PENDING', 'READING', 'READ', 'ABANDONED'])('acepta el estado %s', async (status) => {
    expect(await errorFields(entry({ status }))).toEqual([]);
  });

  test.each([
    ['userId', { userId: undefined }],
    ['bookId', { bookId: ' ' }],
    ['book', { book: undefined }],
    ['book.title', { book: { authors: ['Julio Cortázar'] } }],
    ['book.isbn', { book: { title: 'Rayuela', isbn: '978-84' } }],
    ['status', { status: 'read' }],
    ['formats.0', { formats: ['AUDIO'] }],
    ['formats', { formats: ['DIGITAL', 'DIGITAL'] }],
  ])('rechaza %s no válido', async (field, extra) => {
    expect(await errorFields(entry(extra))).toContain(field);
  });

  test('owned y wishlist son incompatibles', async () => {
    expect(await errorFields(entry({ owned: true, wishlist: true }))).toEqual(['wishlist']);
    expect(await errorFields(entry({ owned: true }))).toEqual([]);
    expect(await errorFields(entry({ wishlist: true }))).toEqual([]);
  });

  test('declara único el libro por usuario', () => {
    expect(Entry.schema.indexes()).toContainEqual([
      { userId: 1, bookId: 1 },
      expect.objectContaining({ unique: true }),
    ]);
  });
});
