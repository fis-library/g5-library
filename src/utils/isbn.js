const checkDigit13 = (digits) => {
  const sum = [...digits].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
};

const isIsbn10 = (value) =>
  /^\d{9}[\dX]$/.test(value) &&
  [...value].reduce((total, d, i) => total + (d === 'X' ? 10 : Number(d)) * (10 - i), 0) % 11 === 0;

// Acepta ISBN-10 o ISBN-13, con o sin guiones. Devuelve el ISBN-13, o null si no es válido.
const toIsbn13 = (value) => {
  if (typeof value !== 'string') return null;
  const isbn = value.replace(/[\s-]/g, '').toUpperCase();
  if (isIsbn10(isbn)) {
    const base = `978${isbn.slice(0, 9)}`;
    return base + checkDigit13(base);
  }
  return /^97[89]\d{10}$/.test(isbn) && checkDigit13(isbn.slice(0, 12)) === isbn[12] ? isbn : null;
};

module.exports = { toIsbn13 };
