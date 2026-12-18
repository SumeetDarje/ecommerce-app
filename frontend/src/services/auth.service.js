import api from './api.js';

// Each function returns just the useful part of the response.
export const registerUser = (payload) =>
  api.post('/auth/register', payload).then((res) => res.data.data);

export const loginUser = (payload) =>
  api.post('/auth/login', payload).then((res) => res.data.data);

export const logoutUser = () => api.post('/auth/logout');

export const forgotPassword = (email) =>
  api.post('/auth/forgot-password', { email }).then((res) => res.data);

export const resetPassword = ({ token, password }) =>
  api.post('/auth/reset-password', { token, password }).then((res) => res.data);