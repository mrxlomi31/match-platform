import axios from 'axios';

// Localhost ya da 192.168.100.158 kullan
const API_URL = process.env.REACT_APP_API_URL || 'http://192.168.100.158:5000/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
