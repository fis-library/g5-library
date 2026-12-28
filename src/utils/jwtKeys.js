// Clave pública de Auth: JWT_PUBLIC_KEY o, si está vacía, el JWKS de JWT_JWKS_URL.
const { createPublicKey } = require('node:crypto');
const config = require('../config');

const REFRESH_MS = 10_000;

let keys = new Map();
let fetchedAt = -Infinity;
let pending = null;

const download = async () => {
  try {
    const res = await fetch(config.jwtJwksUrl, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const jwks = await res.json();
    keys = new Map(jwks.keys.map((k) => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
    fetchedAt = Date.now();
  } catch (err) {
    console.warn(`No se han podido obtener las claves de Auth: ${err.message}`);
    throw err;
  }
};

const getKey = async (kid) => {
  if (config.jwtPublicKey) return config.jwtPublicKey;
  // Con un kid desconocido se vuelven a bajar, como mucho cada 10 s. Las peticiones simultáneas comparten la descarga.
  if (!keys.has(kid) && Date.now() - fetchedAt > REFRESH_MS) {
    pending ??= download().finally(() => {
      pending = null;
    });
    await pending;
  }
  if (!keys.has(kid)) throw new Error('Clave desconocida');
  return keys.get(kid);
};

module.exports = { getKey };
