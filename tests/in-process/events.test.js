// Sobre común de los eventos (broker.md del repositorio docs). No necesita MongoDB.
const { publish } = require('../../src/utils/events');

test('el evento lleva los cinco campos del sobre, con un UUID y la fecha en UTC', () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  const event = publish('library.book.status_changed', { bookId: 'bk_0001' });
  log.mockRestore();
  expect(event).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/),
    type: 'library.book.status_changed',
    source: 'library',
    occurredAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
    data: { bookId: 'bk_0001' },
  });
});
