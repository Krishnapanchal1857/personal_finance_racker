// Mirrors server/utils/categories.js. The server is the authority and re-validates everything.
export const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Gifts', 'Other Income'];
export const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Transportation', 'Rent', 'Education',
  'Entertainment', 'Healthcare', 'Bills', 'Travel', 'Other Expenses',
];
export const CATEGORIES_BY_TYPE = { income: INCOME_CATEGORIES, expense: EXPENSE_CATEGORIES };

// One stable colour per category (reused by charts in Phase 5).
export const CATEGORY_COLORS = {
  Salary: '#10B981', Freelancing: '#14B8A6', Business: '#0EA5E9', Investments: '#6366F1', Gifts: '#EC4899', 'Other Income': '#84CC16',
  Food: '#F97316', Shopping: '#A855F7', Transportation: '#3B82F6', Rent: '#EF4444', Education: '#EAB308',
  Entertainment: '#F43F5E', Healthcare: '#06B6D4', Bills: '#64748B', Travel: '#8B5CF6', 'Other Expenses': '#78716C',
};
