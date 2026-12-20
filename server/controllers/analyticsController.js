import asyncHandler from '../utils/asyncHandler.js';
import * as analyticsService from '../services/analyticsService.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await analyticsService.getSummary(req.user._id, res.locals.query.month);
  res.json({ success: true, summary: data });
});
