import api from './api';

export const getBudgets = (params, signal) => api.get('/budgets', { params, signal }).then((r) => r.data);
export const createBudget = (payload) => api.post('/budgets', payload).then((r) => r.data.budget);
export const updateBudget = (id, payload) => api.put(`/budgets/${id}`, payload).then((r) => r.data.budget);
export const deleteBudget = (id) => api.delete(`/budgets/${id}`).then((r) => r.data);
