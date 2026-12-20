import api from './api';

export const listTransactions = (params, signal) => api.get('/transactions', { params, signal }).then((r) => r.data);
export const getTransaction = (id, signal) => api.get(`/transactions/${id}`, { signal }).then((r) => r.data.transaction);
// Create/update resolve with { transaction, budgetAlerts } so callers can notify about budgets.
export const createTransaction = (payload) => api.post('/transactions', payload).then((r) => r.data);
export const updateTransaction = (id, payload) => api.put(`/transactions/${id}`, payload).then((r) => r.data);
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`).then((r) => r.data);
