import asyncHandler from '../utils/asyncHandler.js';
import * as service from '../services/transactionService.js';
import { getAlertsForTransaction } from '../services/budgetService.js';

export const create = asyncHandler(async (req, res) => {
  const transaction = await service.createTransaction(req.user._id, req.body);
  const budgetAlerts = await getAlertsForTransaction(req.user._id, transaction);
  res.status(201).json({ success: true, transaction, budgetAlerts });
});

export const list = asyncHandler(async (req, res) => {
  const result = await service.listTransactions(req.user._id, res.locals.query);
  res.json({ success: true, ...result });
});

export const getOne = asyncHandler(async (req, res) => {
  res.json({ success: true, transaction: await service.getTransaction(req.user._id, req.params.id) });
});

export const update = asyncHandler(async (req, res) => {
  const transaction = await service.updateTransaction(req.user._id, req.params.id, req.body);
  const budgetAlerts = await getAlertsForTransaction(req.user._id, transaction);
  res.json({ success: true, transaction, budgetAlerts });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteTransaction(req.user._id, req.params.id);
  res.json({ success: true, message: 'Transaction deleted.' });
});
