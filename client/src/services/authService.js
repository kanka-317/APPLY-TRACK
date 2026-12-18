import api from './api';

export async function registerUser({ name, email, password }) {
  const { data } = await api.post('/auth/register', { name, email, password });
  return data.user;
}

export async function loginUser({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data.user;
}

export async function logoutUser() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/session');
  return data.user;
}
