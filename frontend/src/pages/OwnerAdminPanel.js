import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './OwnerAdminPanel.css';

const API_URL = 'http://192.168.100.158:5000/api';

export default function OwnerAdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [tab, setTab] = useState('stats');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/owner-admin-login');
      return;
    }
    fetchAdminData();
  }, [tab]);

  const getAxiosConfig = () => {
    return {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
      },
    };
  };

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      if (tab === 'stats') {
        const res = await axios.get(`${API_URL}/owner/statistics`, getAxiosConfig());
        setStats(res.data);
      } else if (tab === 'users') {
        const res = await axios.get(`${API_URL}/owner/users?limit=100`, getAxiosConfig());
        setUsers(res.data);
      } else if (tab === 'flagged') {
        const res = await axios.get(`${API_URL}/owner/flagged-messages`, getAxiosConfig());
        setFlaggedMessages(res.data);
      } else if (tab === 'conversations') {
        const res = await axios.get(`${API_URL}/owner/conversations`, getAxiosConfig());
        setConversations(res.data);
      } else if (tab === 'reports') {
        const res = await axios.get(`${API_URL}/owner/reports`, getAxiosConfig());
        setReports(res.data);
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        localStorage.removeItem('adminToken');
        navigate('/owner-admin-login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewConversation = async (matchId) => {
    try {
      const res = await axios.get(`${API_URL}/owner/conversations/${matchId}`, getAxiosConfig());
      setConversationMessages(res.data.messages);
      setSelectedConversation(res.data);
    } catch (err) {
      if (err.response?.data?.restricted) {
        alert('Bu sohbetin mesajları gizli tutulmuştur.');
      } else {
        console.error(err);
      }
    }
  };

  const handleViewReport = async (reportId) => {
    try {
      const res = await axios.get(`${API_URL}/owner/reports/${reportId}`, getAxiosConfig());
      setSelectedReport(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeactivateUser = async (userId) => {
    if (!window.confirm('Bu üyeyi deaktif etmek istediğinizden emin misiniz?')) return;
    try {
      await axios.put(`${API_URL}/owner/users/${userId}/deactivate`, {}, getAxiosConfig());
      setUsers(users.filter((u) => u.id !== userId));
      alert('Üye deaktif edildi');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Bu üyeyi tamamen silmek istediğinizden emin misiniz?')) return;
    try {
      await axios.delete(`${API_URL}/owner/users/${userId}/delete`, getAxiosConfig());
      setUsers(users.filter((u) => u.id !== userId));
      alert('Üye silindi');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm('Bu mesajı silmek istediğinizden emin misiniz?')) return;
    try {
      await axios.delete(`${API_URL}/owner/messages/${messageId}/delete`, getAxiosConfig());
      setFlaggedMessages(flaggedMessages.filter((m) => m.id !== messageId));
      alert('Mesaj silindi');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/owner-admin-login');
  };

  const parseReportedMessages = (data) => {
    try {
      if (typeof data === 'string') {
        return JSON.parse(data);
      }
      return data || [];
    } catch (e) {
      console.error('Mesaj parse hatası:', e);
      return [];
    }
  };

  if (loading && tab !== 'conversations' && tab !== 'reports') return <div className="loading">Yükleniyor...</div>;

  return (
    <div className="owner-admin-container">
      <div className="owner-admin-header">
        <h1>Yonetim Paneli - Match Platform</h1>
        <button className="logout-btn" onClick={handleLogout}>Cikis Yap</button>
      </div>

      <div className="admin-tabs">
        <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>
          Istatistikler
        </button>
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
          Uyeler
        </button>
        <button className={tab === 'conversations' ? 'active' : ''} onClick={() => setTab('conversations')}>
          Sohbetler
        </button>
        <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>
          Raporlar
        </button>
        <button className={tab === 'flagged' ? 'active' : ''} onClick={() => setTab('flagged')}>
          Uygunsuz Mesajlar
        </button>
      </div>

      <div className="admin-content">
        {tab === 'stats' && stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Toplam Uye</h3>
              <p className="stat-value">{stats.total_users}</p>
            </div>
            <div className="stat-card warning">
              <h3>Uygunsuz Mesajlar</h3>
              <p className="stat-value">{stats.flagged_messages}</p>
            </div>
            <div className="stat-card">
              <h3>Cinsiyet Dagilimi</h3>
              <ul className="stat-list">
                {stats.gender_distribution.map((g) => (
                  <li key={g.gender}>
                    <span>{g.gender === 'male' ? 'Erkek' : g.gender === 'female' ? 'Kadin' : 'Diger'}:</span>
                    <strong>{g.count}</strong>
                  </li>
                ))}
              </ul>
            </div>
            <div className="stat-card">
              <h3>En Cok Eslesmeler</h3>
              <ul className="stat-list">
                {stats.top_areas.length > 0 ? (
                  stats.top_areas.map((a) => (
                    <li key={a.location}>
                      <span>{a.location}:</span>
                      <strong>{a.match_count}</strong>
                    </li>
                  ))
                ) : (
                  <li>Henuz eslesmeler yok</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="users-section">
            <h2>Tum Uyeler ({users.length})</h2>
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Kullanici Adi</th>
                    <th>Email</th>
                    <th>Cinsiyet</th>
                    <th>Yas</th>
                    <th>Konum</th>
                    <th>Mesajlar</th>
                    <th>Islemler</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td><strong>{user.username}</strong></td>
                      <td>{user.email}</td>
                      <td>{user.gender === 'male' ? 'Erkek' : user.gender === 'female' ? 'Kadin' : 'Diger'}</td>
                      <td>{user.age}</td>
                      <td>{user.location || '-'}</td>
                      <td>
                        <span className={`badge ${user.messages_readable ? 'readable' : 'private'}`}>
                          {user.messages_readable ? 'Okunabilir' : 'Gizli'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-deactivate" onClick={() => handleDeactivateUser(user.id)}>
                            Deaktif
                          </button>
                          <button className="btn-delete" onClick={() => handleDeleteUser(user.id)}>
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'conversations' && !selectedConversation && (
          <div className="conversations-section">
            <h2>Tum Sohbetler ({conversations.length})</h2>
            {conversations.length === 0 ? (
              <div className="empty-state"><p>Henuz sohbet bulunmamaktadir</p></div>
            ) : (
              <div className="conversations-list">
                {conversations.map((conv) => (
                  <div key={conv.match_id} className="conversation-item">
                    <div className="conv-info">
                      <h4>{conv.user1_username} - {conv.user2_username}</h4>
                      <p className="conv-details">
                        {conv.user1_first_name} {conv.user1_last_name} - {conv.user2_first_name} {conv.user2_last_name}
                      </p>
                      <p className="message-count">
                        {conv.message_count} mesaj
                        {!conv.user1_messages_readable || !conv.user2_messages_readable ? (
                          <span className="restricted-badge">GIZLI</span>
                        ) : null}
                      </p>
                    </div>
                    <button className="view-btn" onClick={() => handleViewConversation(conv.match_id)}>
                      Goster
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'conversations' && selectedConversation && (
          <div className="conversation-detail">
            <button className="back-btn" onClick={() => setSelectedConversation(null)}>
              Geri Don
            </button>
            <h2>Sohbet Detaylari</h2>
            <div className="messages-view">
              {conversationMessages.length === 0 ? (
                <div className="empty-state"><p>Sohbette mesaj yok</p></div>
              ) : (
                conversationMessages.map((msg) => (
                  <div key={msg.id} className="msg-item">
                    <div className="msg-header">
                      <strong>{msg.first_name} {msg.last_name} ({msg.username})</strong>
                      <span className="msg-time">
                        {new Date(msg.created_at).toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <p className="msg-content">{msg.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'reports' && !selectedReport && (
          <div className="reports-section">
            <h2>Gelen Raporlar ({reports.length})</h2>
            {reports.length === 0 ? (
              <div className="empty-state"><p>Henuz rapor bulunmamaktadir</p></div>
            ) : (
              <div className="reports-list">
                {reports.map((report) => (
                  <div key={report.id} className="report-item">
                    <div className="report-header">
                      <h4>
                        <strong>{report.reporter_username}</strong> tarafindan <strong>{report.reported_username}</strong> hakkinda
                      </h4>
                      <span className={`report-status ${report.status}`}>{report.status === 'pending' ? 'Beklemede' : 'Incelendi'}</span>
                    </div>
                    <p className="report-reason"><strong>Neden:</strong> {report.reason}</p>
                    <p className="report-desc"><strong>Aciklama:</strong> {report.description}</p>
                    <button className="view-report-btn" onClick={() => handleViewReport(report.id)}>
                      Detaylari Gor
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'reports' && selectedReport && (
          <div className="report-detail">
            <button className="back-btn" onClick={() => setSelectedReport(null)}>
              Geri Don
            </button>
            <h2>Rapor Detaylari</h2>
            <div className="report-info">
              <p><strong>Reporter:</strong> {selectedReport.reporter_username}</p>
              <p><strong>Rapor Edilen:</strong> {selectedReport.reported_username}</p>
              <p><strong>Neden:</strong> {selectedReport.reason}</p>
              <p><strong>Aciklama:</strong> {selectedReport.description}</p>
              <p><strong>Tarih:</strong> {new Date(selectedReport.created_at).toLocaleString('tr-TR')}</p>
            </div>
            <div className="reported-messages">
              <h3>Rapor Edilen Mesajlar:</h3>
              {parseReportedMessages(selectedReport.reported_messages).length > 0 ? (
                parseReportedMessages(selectedReport.reported_messages).map((msg, idx) => (
                  <div key={msg.id || idx} className="reported-msg">
                    <p className="msg-content">{msg.content}</p>
                    <small>{new Date(msg.created_at).toLocaleString('tr-TR')}</small>
                  </div>
                ))
              ) : (
                <p>Mesaj bulunamadi</p>
              )}
            </div>
          </div>
        )}

        {tab === 'flagged' && (
          <div className="flagged-section">
            <h2>Uygunsuz Mesajlar ({flaggedMessages.length})</h2>
            {flaggedMessages.length === 0 ? (
              <div className="empty-state"><p>Uygunsuz mesaj yok</p></div>
            ) : (
              <div className="flagged-list">
                {flaggedMessages.map((msg) => (
                  <div key={msg.id} className="flagged-item">
                    <div className="message-header">
                      <strong>{msg.username}</strong>
                      <span className="timestamp">
                        {new Date(msg.created_at).toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <p className="message-content">{msg.content}</p>
                    <button className="btn-delete-msg" onClick={() => handleDeleteMessage(msg.id)}>
                      Mesaji Sil
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
