import asyncHandler from '../utils/asyncHandler.js';
import * as analyticsService from '../services/analyticsService.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await analyticsService.getSummary(req.user._id, res.locals.query.month);
  res.json({ success: true, summary: data });
});

export const categoryExpenses = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.getCategoryExpenses(req.user._id, res.locals.query)) });
});

export const monthlyTrends = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.getMonthlyTrends(req.user._id, res.locals.query)) });
});

export const balanceTrends = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await analyticsService.getBalanceTrends(req.user._id, res.locals.query)) });
});
