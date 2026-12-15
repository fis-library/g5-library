// Planes (dummy de SPACE). Pricing de los mockups de Autenticación: PREQ-001..005.
const PLAN_ORDER = ['BASIC', 'MEDIUM', 'ADVANCED'];

const PLAN_LIMITS = {
  BASIC: { maxBooks: 15, maxCustomLists: 2, maxActiveLoans: 3, bookImport: false, bookExport: false },
  MEDIUM: { maxBooks: 25, maxCustomLists: 8, maxActiveLoans: 15, bookImport: false, bookExport: false },
  ADVANCED: { maxBooks: 50, maxCustomLists: 16, maxActiveLoans: 30, bookImport: true, bookExport: true },
};

module.exports = { PLAN_ORDER, PLAN_LIMITS, DEFAULT_PLAN: 'BASIC' };
