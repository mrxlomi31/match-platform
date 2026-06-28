import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import './Auth.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log('Login attempt:', email);
      const res = await api.post('/auth/login', { email, password });
      console.log('Login successful:', res.data);
      
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      window.location.href = '/discover';
    } catch (err) {
      console.error('Login error:', err);
      const errorMsg = err.response?.data?.error || 'Giriş başarısız';
      setError(errorMsg);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Match Platformu - Giris</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Sifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Giris Yap</button>
        </form>
        <p>
          Hesabiniz yok mu? <Link to="/register">Kaydol</Link>
        </p>
        <p className="admin-link">
          <Link to="/owner-admin-login">Site Yoneticisi Girisi</Link>
        </p>
      </div>
    </div>
  );
}
