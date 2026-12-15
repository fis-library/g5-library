// El plan llega en la cabecera X-Plan. Más adelante vendrá del JWT o de SPACE (por decidir).
const { PLAN_ORDER, PLAN_LIMITS, DEFAULT_PLAN } = require('../config/plans');
const ApiError = require('./apiError');

const getPlan = (req) => {
  const plan = (req.get('X-Plan') || '').trim().toUpperCase() || DEFAULT_PLAN;
  if (!PLAN_ORDER.includes(plan)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Datos no válidos.', {
      fields: { 'X-Plan': [`Plan desconocido. Usa uno de: ${PLAN_ORDER.join(', ')}.`] },
    });
  }
  return plan;
};

const getLimit = (req, name) => PLAN_LIMITS[getPlan(req)][name];

// 403 FEATURE_NOT_IN_PLAN si el plan no incluye la funcionalidad.
const requireFeature = (req, feature, label) => {
  if (getLimit(req, feature)) return;
  const plans = PLAN_ORDER.filter((p) => PLAN_LIMITS[p][feature]);
  const where = plans.join(' y ') || 'ningún plan';
  throw new ApiError(403, 'FEATURE_NOT_IN_PLAN', `${label} está disponible en ${where}.`, { feature });
};

// Son límites totales: no hay fecha de renovación.
const usageLimitExceeded = (limit, value, message) =>
  new ApiError(403, 'USAGE_LIMIT_EXCEEDED', message, { limit, value });

module.exports = { getPlan, getLimit, requireFeature, usageLimitExceeded };
