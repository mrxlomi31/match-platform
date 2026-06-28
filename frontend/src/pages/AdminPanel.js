import React, { useState, useEffect } from 'react';
import api from '../api';
import './AdminPanel.css';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [tab, setTab] = useState('stats');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, [tab]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      if (tab === 'stats') {
        const res = await api.get('/admin/statistics');
        setStats(res.data);
      } else if (tab === 'users') {
        const res = await api.get('/admin/users?limit=100');
        setUsers(res.data);
      } else if (tab === 'flagged') {
        const res = await api.get('/admin/flagged-messages');
        setFlaggedMessages(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateUser = async (userId) => {
    if (!window.confirm('Kullanıcıyı deaktive etmek istediğinizden emin misiniz?')) return;
    try {
      await api.put(`/admin/users/${userId}/deactivate`);
      setUsers(users.filter((u) => u.id !== userId));
      alert('Kullanıcı deaktive edildi');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="loading">Yükleniyor...</div>;

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>🔐 Admin Paneli</h1>
      </div>

      <div className="admin-tabs">
        <button
          className={tab === 'stats' ? 'active' : ''}
          onClick={() => { setTab('stats'); fetchAdminData(); }}
        >
          📊 İstatistikler
        </button>
        <button
          className={tab === 'users' ? 'active' : ''}
          onClick={() => { setTab('users'); fetchAdminData(); }}
        >
          👥 Üyeler
        </button>
        <button
          className={tab === 'flagged' ? 'active' : ''}
          onClick={() => { setTab('flagged'); fetchAdminData(); }}
        >
          🚩 Flagged Mesajlar
        </button>
      </div>

      <div className="admin-content">
        {tab === 'stats' && stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>👥 Toplam Üye</h3>
              <p>{stats.total_users}</p>
            </div>
            <div className="stat-card">
              <h3>⚠️ Flagged Mesajlar</h3>
              <p>{stats.flagged_messages}</p>
            </div>
            <div className="stat-card gender-stats">
              <h3>👤 Cinsiyet Dağılımı</h3>
              <ul>
                {stats.gender_distribution.map((g) => (
                  <li key={g.gender}>
                    {g.gender}: {g.count}
                  </li>
                ))}
              </ul>
            </div>
            <div className="stat-card top-areas">
              <h3>📍 En Çok Eşleşme Alanları</h3>
              <ul>
                {stats.top_areas.map((a, i) => (
                  <li key={i}>
                    {a.location}: {a.match_count}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="users-table">
            <table>
              <thead>
                <tr>
                  <th>Kullanıcı Adı</th>
                  <th>Email</th>
                  <th>Cinsiyet</th>
                  <th>Yaş</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.username}</td>
                    <td>{user.email}</td>
                    <td>{user.gender}</td>
                    <td>{user.age}</td>
                    <td>
                      <button onClick={() => handleDeactivateUser(user.id)}>
                        ❌ Deaktive Et
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'flagged' && (
          <div className="flagged-messages">
            {flaggedMessages.length === 0 ? (
              <p>Flagged mesaj yok</p>
            ) : (
              flaggedMessages.map((msg) => (
                <div key={msg.id} className="flagged-item">
                  <p>
                    <strong>{msg.username}:</strong> {msg.content}
                  </p>
                  <small>{new Date(msg.created_at).toLocaleString('tr-TR')}</small>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
