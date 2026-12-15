const { spawn } = require('node:child_process');
const path = require('node:path');

const port = 3999;
const base = `http://localhost:${port}/api/v1`;
let server;

beforeAll((done) => {
  server = spawn(process.execPath, [path.join(__dirname, '../../src/server.js')], {
    env: { ...process.env, PORT: String(port) },
  });
  server.stdout.once('data', () => done());
});

afterAll((done) => {
  server.once('exit', () => done());
  server.kill();
});

test('el servidor arrancado responde en /health', async () => {
  expect((await fetch(`${base}/health`)).status).toBe(200);
});

test('una ruta de la biblioteca pide token y responde 501 con él', async () => {
  expect((await fetch(`${base}/library/books`)).status).toBe(401);
  const res = await fetch(`${base}/library/books`, { headers: { Authorization: 'Bearer dummy-u_123' } });
  expect(res.status).toBe(501);
});
