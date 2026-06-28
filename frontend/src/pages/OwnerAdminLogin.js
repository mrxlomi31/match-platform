import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './OwnerAdminLogin.css';

const API_URL = 'http://192.168.100.158:5000/api';

export default function OwnerAdminLogin() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('1234');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/owner/login`, { username, password });
      localStorage.setItem('adminToken', res.data.token);
      navigate('/owner-admin');
    } catch (err) {
      setError('Kullanıcı adı veya şifre hatalı');
    }
  };

  return (
    <div className="owner-admin-login-container">
      <div className="owner-admin-card">
        <div className="admin-header">
          <h1>🔐 Site Yönetim Paneli</h1>
          <p>Site sahibi girişi</p>
        </div>
        
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Kullanıcı Adı</label>
            <input
              type="text"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>Şifre</label>
            <input
              type="password"
              placeholder="1234"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="admin-login-btn">Girişi Yap</button>
        </form>
      </div>
    </div>
  );
}
