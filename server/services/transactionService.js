import Transaction from '../models/Transaction.js';
import ApiError from '../utils/ApiError.js';
import escapeRegex from '../utils/escapeRegex.js';

// Every query below is scoped by userId: a user can never read or change another user's records.
const notFound = () => new ApiError(404, 'Transaction not found.');

export const createTransaction = (userId, data) => Transaction.create({ ...data, userId });

export const listTransactions = async (userId, { type, category, from, to, search, sort, page, limit }) => {
  const filter = { userId };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const direction = sort === 'oldest' ? 1 : -1;
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ date: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return { items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
};

export const getTransaction = async (userId, id) => {
  const transaction = await Transaction.findOne({ _id: id, userId });
  if (!transaction) throw notFound();
  return transaction;
};

export const updateTransaction = async (userId, id, data) => {
  const transaction = await getTransaction(userId, id);
  transaction.set(data);
  await transaction.save(); // runs model validators
  return transaction;
};

export const deleteTransaction = async (userId, id) => {
  const deleted = await Transaction.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw notFound();
};
