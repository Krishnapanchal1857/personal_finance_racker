import asyncHandler from '../utils/asyncHandler.js';
import * as service from '../services/budgetService.js';

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, budget: await service.createBudget(req.user._id, req.body) });
});

export const list = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await service.listBudgets(req.user._id, res.locals.query)) });
});

export const update = asyncHandler(async (req, res) => {
  res.json({ success: true, budget: await service.updateBudget(req.user._id, req.params.id, req.body) });
});

export const remove = asyncHandler(async (req, res) => {
  await service.deleteBudget(req.user._id, req.params.id);
  res.json({ success: true, message: 'Budget deleted.' });
});
