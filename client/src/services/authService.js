import api from './api';

export const registerRequest = (payload) => api.post('/auth/register', payload).then((r) => r.data);
export const loginRequest = (payload) => api.post('/auth/login', payload).then((r) => r.data);
export const meRequest = () => api.get('/auth/me').then((r) => r.data);
export const updateProfileRequest = (payload) => api.put('/auth/me', payload).then((r) => r.data);
export const changePasswordRequest = (payload) => api.put('/auth/password', payload).then((r) => r.data);
