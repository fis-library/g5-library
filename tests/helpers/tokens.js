// Firma tokens como los de Auth con un par de claves propio de los tests.
const { generateKeyPairSync } = require('node:crypto');
const jwt = require('jsonwebtoken');

const USER_ID = '675f1a2b3c4d5e6f7a8b9c0d';
const OTHER_USER_ID = '675f1a2b3c4d5e6f7a8b9c01';

const newKeys = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

// Un claim a undefined en "changes" se quita del token.
const sign = (privateKey, changes = {}, options = {}) => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: USER_ID,
    username: 'ana_lectora',
    roles: ['user'],
    iss: 'buks-auth',
    aud: 'buks',
    iat: now,
    exp: now + 900,
    ...changes,
  };
  const payload = Object.fromEntries(Object.entries(claims).filter(([, v]) => v !== undefined));
  const noTimestamp = payload.iat === undefined;
  return jwt.sign(payload, privateKey, { algorithm: 'RS256', noTimestamp, ...options });
};

module.exports = { USER_ID, OTHER_USER_ID, newKeys, sign };
