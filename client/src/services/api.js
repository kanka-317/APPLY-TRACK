import axios from 'axios';

// Shared Axios client; withCredentials ensures httpOnly JWT cookies are sent on every request
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
