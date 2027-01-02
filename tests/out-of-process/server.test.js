const { spawn } = require('node:child_process');
const path = require('node:path');
const { USER_ID, newKeys, sign } = require('../helpers/tokens');

const port = 3999;
const base = `http://localhost:${port}/api/v1/library`;
const keys = newKeys();
let server;

beforeAll((done) => {
  server = spawn(process.execPath, [path.join(__dirname, '../../src/server.js')], {
    env: { ...process.env, PORT: String(port), ENV: 'prod', JWT_PUBLIC_KEY: keys.publicKey },
  });
  server.stdout.once('data', () => done());
});

afterAll((done) => {
  server.once('exit', () => done());
  server.kill();
});

const getLists = (token) =>
  fetch(`${base}/lists`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

test('el servidor arrancado responde en /health', async () => {
  expect((await fetch(`${base}/health`)).status).toBe(200);
});

test('una ruta de la biblioteca pide un JWT y responde 501 con él', async () => {
  expect((await getLists()).status).toBe(401);
  expect((await getLists(`dummy-${USER_ID}`)).status).toBe(401);
  expect((await getLists(sign(keys.privateKey))).status).toBe(501);
});
