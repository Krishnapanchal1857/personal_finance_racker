import api from './api';

export const getSummary = (month, signal) =>
  api.get('/analytics/summary', { params: month ? { month } : undefined, signal }).then((r) => r.data.summary);
