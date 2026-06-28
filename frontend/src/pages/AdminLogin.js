import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import './Auth.css';

export default function AdminLogin({ setToken, setUser }) {
  const [email, setEmail] = useState('admin@matchplatform.com');
  const [password, setPassword] = useState('admin123456');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login', { email, password });
      
      // Admin olup olmadığını kontrol et
      if (!res.data.user.is_admin) {
        setError('Bu hesap admin hesabı değildir');
        return;
      }
      
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.error || 'Giriş başarısız');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card admin-login-card">
        <h2>🔐 Admin Paneli Girişi</h2>
        <p className="admin-hint">Sadece yöneticiler için</p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Admin Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Admin Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Admin Girişi Yap</button>
        </form>
        <p>
          Normal kullanıcı mısınız? <Link to="/login">Giriş Yap</Link>
        </p>
      </div>
    </div>
  );
}
