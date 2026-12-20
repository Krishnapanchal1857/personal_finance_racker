import Transaction from '../models/Transaction.js';

// "YYYY-MM" for a UTC date.
const monthKey = (date) => date.toISOString().slice(0, 7);
const monthStart = (key) => new Date(`${key}-01T00:00:00.000Z`);
const addMonths = (date, n) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));

// Percentage change rounded to 1 decimal. Null when there is no meaningful baseline.
const percentChange = (current, previous) => {
  if (!previous) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
};

const sumWhere = (type, range) => ({
  $sum: {
    $cond: [
      { $and: [{ $eq: ['$type', type] }, ...(range ? [{ $gte: ['$date', range[0]] }, { $lt: ['$date', range[1]] }] : [])] },
      '$amount',
      0,
    ],
  },
});
const countWhere = (range) => ({ $sum: { $cond: [{ $and: [{ $gte: ['$date', range[0]] }, { $lt: ['$date', range[1]] }] }, 1, 0] } });

/**
 * Dashboard summary for one user. Everything is scoped by userId and computed in a single
 * aggregation so the numbers always agree with each other. All amounts are integer paise.
 */
export const getSummary = async (userId, requestedMonth) => {
  const key = requestedMonth || monthKey(new Date());
  const start = monthStart(key);
  const next = addMonths(start, 1);
  const prevStart = addMonths(start, -1);
  const current = [start, next];
  const previous = [prevStart, start];
  const beforeCurrent = [new Date('1900-01-01T00:00:00.000Z'), start];

  const [totals] = await Transaction.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: null,
        income: sumWhere('income'),
        expense: sumWhere('expense'),
        monthIncome: sumWhere('income', current),
        monthExpense: sumWhere('expense', current),
        prevIncome: sumWhere('income', previous),
        prevExpense: sumWhere('expense', previous),
        beforeIncome: sumWhere('income', beforeCurrent),
        beforeExpense: sumWhere('expense', beforeCurrent),
        monthCount: countWhere(current),
        prevCount: countWhere(previous),
        beforeCount: countWhere(beforeCurrent),
      },
    },
  ]);

  const t = totals || {};
  const n = (v) => v || 0;
  const income = n(t.income);
  const expense = n(t.expense);
  const balance = income - expense;
  const monthNet = n(t.monthIncome) - n(t.monthExpense);
  const prevNet = n(t.prevIncome) - n(t.prevExpense);
  const balanceBeforeMonth = n(t.beforeIncome) - n(t.beforeExpense);

  const hasPreviousMonth = n(t.prevCount) > 0;
  const hasHistoryBeforeMonth = n(t.beforeCount) > 0;

  const [top] = await Transaction.aggregate([
    { $match: { userId, type: 'expense', date: { $gte: start, $lt: next } } },
    { $group: { _id: '$category', amount: { $sum: '$amount' } } },
    { $sort: { amount: -1, _id: 1 } },
    { $limit: 1 },
  ]);

  return {
    month: key,
    previousMonth: monthKey(prevStart),
    totals: { income, expense, balance, savings: balance },
    thisMonth: { income: n(t.monthIncome), expense: n(t.monthExpense), net: monthNet, transactions: n(t.monthCount) },
    lastMonth: { income: n(t.prevIncome), expense: n(t.prevExpense), net: prevNet, transactions: n(t.prevCount) },
    // Null means "not enough history to compare" (e.g. nothing recorded last month).
    changes: {
      balance: hasHistoryBeforeMonth ? percentChange(balance, balanceBeforeMonth) : null,
      income: hasPreviousMonth ? percentChange(n(t.monthIncome), n(t.prevIncome)) : null,
      expense: hasPreviousMonth ? percentChange(n(t.monthExpense), n(t.prevExpense)) : null,
      savings: hasPreviousMonth ? percentChange(monthNet, prevNet) : null,
    },
    savingsRate: income > 0 ? Math.round((balance / income) * 1000) / 10 : null,
    topExpenseCategory: top ? { category: top._id, amount: top.amount } : null,
  };
};

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------
const DAY_MS = 86400000;
const dayKey = (date) => date.toISOString().slice(0, 10);
const startOfTodayUtc = () => new Date(`${dayKey(new Date())}T00:00:00.000Z`);

/** Expense totals per category (optionally within an inclusive date range), largest first. */
export const getCategoryExpenses = async (userId, { from, to }) => {
  const match = { userId, type: 'expense' };
  if (from || to) match.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };

  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$category', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { amount: -1, _id: 1 } },
  ]);
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  return {
    total,
    categories: rows.map((r) => ({
      category: r._id,
      amount: r.amount,
      count: r.count,
      percentage: total ? Math.round((r.amount / total) * 1000) / 10 : 0,
    })),
  };
};

/** Income vs expense for the last N calendar months ending at `month` (default: current). Missing months are zero. */
export const getMonthlyTrends = async (userId, { months, month }) => {
  const endStart = monthStart(month || monthKey(new Date()));
  const firstStart = addMonths(endStart, -(months - 1));
  const rangeEnd = addMonths(endStart, 1);

  const rows = await Transaction.aggregate([
    { $match: { userId, date: { $gte: firstStart, $lt: rangeEnd } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
        income: sumWhere('income'),
        expense: sumWhere('expense'),
      },
    },
  ]);
  const byMonth = new Map(rows.map((r) => [r._id, r]));

  const series = Array.from({ length: months }, (_, i) => {
    const key = monthKey(addMonths(firstStart, i));
    const row = byMonth.get(key);
    const income = row?.income || 0;
    const expense = row?.expense || 0;
    return { month: key, income, expense, net: income - expense };
  });
  return { months: series };
};

/**
 * Running balance, one point per day, for [from, to] (inclusive). `openingBalance` is everything before `from`,
 * so the line starts at the true balance rather than zero. Defaults to the last six calendar months up to today.
 */
export const getBalanceTrends = async (userId, { from, to }) => {
  const end = to || startOfTodayUtc();
  const start = from || addMonths(new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1)), -5);

  const [opening] = await Transaction.aggregate([
    { $match: { userId, date: { $lt: start } } },
    { $group: { _id: null, income: sumWhere('income'), expense: sumWhere('expense'), count: { $sum: 1 } } },
  ]);
  const daily = await Transaction.aggregate([
    { $match: { userId, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        income: sumWhere('income'),
        expense: sumWhere('expense'),
        count: { $sum: 1 },
      },
    },
  ]);
  const byDay = new Map(daily.map((d) => [d._id, d]));

  const openingBalance = (opening?.income || 0) - (opening?.expense || 0);
  let balance = openingBalance;
  const points = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY_MS) {
    const key = dayKey(new Date(t));
    const day = byDay.get(key);
    const income = day?.income || 0;
    const expense = day?.expense || 0;
    balance += income - expense;
    points.push({ date: key, balance, income, expense });
  }
  const transactions = (opening?.count || 0) + daily.reduce((n, d) => n + d.count, 0);
  return { from: dayKey(start), to: dayKey(end), openingBalance, closingBalance: balance, hasData: transactions > 0, points };
};
