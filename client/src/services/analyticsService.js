import api from './api';

export const getSummary = (month, signal) =>
  api.get('/analytics/summary', { params: month ? { month } : undefined, signal }).then((r) => r.data.summary);

export const getCategoryExpenses = (params, signal) => api.get('/analytics/category-expenses', { params, signal }).then((r) => r.data);
export const getMonthlyTrends = (params, signal) => api.get('/analytics/monthly-trends', { params, signal }).then((r) => r.data);
export const getBalanceTrends = (params, signal) => api.get('/analytics/balance-trends', { params, signal }).then((r) => r.data);
