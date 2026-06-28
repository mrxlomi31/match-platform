import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import './Auth.css';

export default function Register() {
  const [form, setForm] = useState({
    email: '',
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    gender: 'male',
    age: 18,
  });
  const [error, setError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [messagesPrivate, setMessagesPrivate] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!termsAccepted) {
      setError('Kurallar ve Sartlari kabul etmelisiniz');
      return;
    }
    try {
      setLoading(true);
      console.log('Register attempt:', form.email);
      const res = await api.post('/auth/register', {
        ...form,
        messages_readable: !messagesPrivate
      });
      console.log('Register successful:', res.data);
      
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      // Sayfayı yenile ve discover'a git
      window.location.href = '/discover';
    } catch (err) {
      console.error('Register error:', err);
      const errorMsg = err.response?.data?.error || 'Kayit basarisi';
      setError(errorMsg);
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Match Platformu - Kaydol</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
            disabled={loading}
          />
          <input
            type="text"
            name="username"
            placeholder="Kullanici Adi"
            value={form.username}
            onChange={handleChange}
            required
            disabled={loading}
          />
          <input
            type="password"
            name="password"
            placeholder="Sifre (en az 6 karakter)"
            value={form.password}
            onChange={handleChange}
            required
            disabled={loading}
          />
          <input
            type="text"
            name="first_name"
            placeholder="Adi"
            value={form.first_name}
            onChange={handleChange}
            required
            disabled={loading}
          />
          <input
            type="text"
            name="last_name"
            placeholder="Soyadi"
            value={form.last_name}
            onChange={handleChange}
            required
            disabled={loading}
          />
          <select name="gender" value={form.gender} onChange={handleChange} disabled={loading}>
            <option value="male">Erkek</option>
            <option value="female">Kadin</option>
            <option value="other">Diger</option>
          </select>
          <input
            type="number"
            name="age"
            placeholder="Yas"
            value={form.age}
            onChange={handleChange}
            min="18"
            required
            disabled={loading}
          />
          <label>
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              disabled={loading}
            />
            <Link to="/rules">Kurallar ve Sartlari</Link> okudum ve kabul ediyorum
          </label>
          <label className="privacy-label">
            <input
              type="checkbox"
              checked={messagesPrivate}
              onChange={(e) => setMessagesPrivate(e.target.checked)}
              disabled={loading}
            />
            Mesajlarimi gizli tut (Site yoneticisi tarafindan okunmasini engelle)
          </label>
          <button type="submit" disabled={loading}>
            {loading ? 'Kaydoliniyor...' : 'Kaydol'}
          </button>
        </form>
        <p>
          Zaten hesabiniz var mi? <Link to="/login">Giris Yap</Link>
        </p>
      </div>
    </div>
  );
}
