import Budget, { OVERALL } from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import ApiError from '../utils/ApiError.js';

export const WARNING_THRESHOLD = 80; // percent of budget used

const monthRange = (month, year) => [new Date(Date.UTC(year, month - 1, 1)), new Date(Date.UTC(year, month, 1))];

/** ok < 80% <= warning <= 100% < exceeded. Spending exactly the budget is a warning, not an overspend. */
export const statusFor = (spent, amount) => {
  if (spent > amount) return 'exceeded';
  return (spent / amount) * 100 >= WARNING_THRESHOLD ? 'warning' : 'ok';
};

const withStats = (budget, spentByCategory, totalSpent) => {
  const spent = budget.category === OVERALL ? totalSpent : spentByCategory.get(budget.category) || 0;
  return {
    ...budget.toJSON(),
    spent,
    remaining: budget.amount - spent, // negative when overspent
    percentage: Math.round((spent / budget.amount) * 1000) / 10,
    status: statusFor(spent, budget.amount),
  };
};

// Spending is always derived from transactions, so budgets stay correct when transactions are added, edited or deleted.
const expenseTotals = async (userId, month, year) => {
  const [start, end] = monthRange(month, year);
  const rows = await Transaction.aggregate([
    { $match: { userId, type: 'expense', date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', amount: { $sum: '$amount' } } },
  ]);
  const byCategory = new Map(rows.map((r) => [r._id, r.amount]));
  return { byCategory, total: rows.reduce((sum, r) => sum + r.amount, 0) };
};

const sortBudgets = (list) =>
  list.sort((a, b) => (a.category === OVERALL ? -1 : b.category === OVERALL ? 1 : a.category.localeCompare(b.category)));

export const listBudgets = async (userId, { month, year }) => {
  const now = new Date();
  const m = month ?? now.getUTCMonth() + 1;
  const y = year ?? now.getUTCFullYear();
  const [budgets, totals] = await Promise.all([Budget.find({ userId, month: m, year: y }), expenseTotals(userId, m, y)]);
  return { month: m, year: y, totalSpent: totals.total, budgets: sortBudgets(budgets.map((b) => withStats(b, totals.byCategory, totals.total))) };
};

const statsFor = async (budget) => {
  const totals = await expenseTotals(budget.userId, budget.month, budget.year);
  return withStats(budget, totals.byCategory, totals.total);
};

const duplicateError = () => new ApiError(409, 'You already have a budget for this category and month.');

export const createBudget = async (userId, data) => {
  try {
    return await statsFor(await Budget.create({ ...data, userId }));
  } catch (err) {
    if (err.code === 11000) throw duplicateError();
    throw err;
  }
};

const findOwned = async (userId, id) => {
  const budget = await Budget.findOne({ _id: id, userId });
  if (!budget) throw new ApiError(404, 'Budget not found.');
  return budget;
};

export const updateBudget = async (userId, id, data) => {
  const budget = await findOwned(userId, id);
  budget.set(data);
  try {
    await budget.save();
  } catch (err) {
    if (err.code === 11000) throw duplicateError();
    throw err;
  }
  return statsFor(budget);
};

export const deleteBudget = async (userId, id) => {
  const deleted = await Budget.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw new ApiError(404, 'Budget not found.');
};

/**
 * Budgets affected by an expense that are at or near their limit. Returned with transaction create/update
 * so the client can show "budget exceeded" / "approaching budget" notifications.
 */
export const getAlertsForTransaction = async (userId, transaction) => {
  if (transaction.type !== 'expense') return [];
  const month = transaction.date.getUTCMonth() + 1;
  const year = transaction.date.getUTCFullYear();
  const budgets = await Budget.find({ userId, month, year, category: { $in: [OVERALL, transaction.category] } });
  if (!budgets.length) return [];
  const totals = await expenseTotals(userId, month, year);
  return budgets
    .map((b) => withStats(b, totals.byCategory, totals.total))
    .filter((b) => b.status !== 'ok')
    .map(({ _id, category, amount, spent, percentage, status, month: m, year: y }) => ({ _id, category, amount, spent, percentage, status, month: m, year: y }));
};
