// $regex de MongoDB distingue tildes: cada letra se busca con todas sus variantes.
const VARIANTS = { a: 'aáàäâã', e: 'eéèëê', i: 'iíìïî', o: 'oóòöôõ', u: 'uúùüû', n: 'nñ', c: 'cç' };

const letterClass = (letter) => {
  const variants = VARIANTS[letter];
  return variants ? `[${variants}${variants.toUpperCase()}]` : letter;
};

// Expresión que encuentra el texto en cualquier posición, sin distinguir mayúsculas ni tildes.
const containsText = (text) => {
  const plain = text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const escaped = plain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped.replace(/[a-z]/g, letterClass), 'i');
};

module.exports = { containsText };
