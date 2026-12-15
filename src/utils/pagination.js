// ?limit=20&offset=0 -> { count, next, previous, results }
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const toInt = (value, fallback, min) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : fallback;
};

const paginate = (req, items) => {
  const limit = Math.min(toInt(req.query.limit, DEFAULT_LIMIT, 1), MAX_LIMIT);
  const offset = toInt(req.query.offset, 0, 0);
  const link = (newOffset) => {
    const url = new URL(req.originalUrl, `${req.protocol}://${req.get('host')}`);
    url.searchParams.set('limit', limit);
    url.searchParams.set('offset', newOffset);
    return url.toString();
  };
  return {
    count: items.length,
    next: offset + limit < items.length ? link(offset + limit) : null,
    previous: offset > 0 ? link(Math.max(offset - limit, 0)) : null,
    results: items.slice(offset, offset + limit),
  };
};

module.exports = paginate;
