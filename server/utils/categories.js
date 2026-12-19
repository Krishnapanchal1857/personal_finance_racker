export const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Gifts', 'Other Income'];
export const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Transportation', 'Rent', 'Education',
  'Entertainment', 'Healthcare', 'Bills', 'Travel', 'Other Expenses',
];
export const CATEGORIES_BY_TYPE = { income: INCOME_CATEGORIES, expense: EXPENSE_CATEGORIES };
export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
export const TRANSACTION_TYPES = ['income', 'expense'];
