import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Chat from './Chat';
import VoiceCall from './VoiceCall';
import './Matches.css';

export default function Matches() {
  const [matchesList, setMatchesList] = useState([]);
  const [likes, setLikes] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [tab, setTab] = useState('matches');
  const [reportReason, setReportReason] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [showReportForm, setShowReportForm] = useState(false);
  const [showVoiceCall, setShowVoiceCall] = useState(false);

  useEffect(() => {
    fetchData();
  }, [tab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (tab === 'matches') {
        const res = await api.get('/matches');
        setMatchesList(res.data);
      } else if (tab === 'likes') {
        const res = await api.get('/likes');
        setLikes(res.data);
      } else if (tab === 'pending') {
        const res = await api.get('/pending');
        setPending(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEndMatch = async (matchId) => {
    if (!window.confirm('Bu eşleşmeyi bitirmek istediğinizden emin misiniz?')) return;
    try {
      await api.delete(`/matches/${parseInt(matchId)}/end`);
      setMatchesList(matchesList.filter(m => m.id !== matchId));
      alert('Eşleşme sonlandırıldı');
    } catch (err) {
      console.error(err);
      alert('Hata: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReportMatch = async (matchId) => {
    if (!reportReason.trim()) {
      alert('Rapor nedeni seçiniz');
      return;
    }
    try {
      console.log('Rapor gönderiliyor - Match ID:', matchId);
      await api.post(`/matches/${parseInt(matchId)}/report`, {
        reason: reportReason,
        description: reportDesc
      });
      alert('Rapor başarıyla gönderildi');
      setShowReportForm(false);
      setReportReason('');
      setReportDesc('');
      setSelectedMatch(null);
    } catch (err) {
      console.error('Rapor gönderme hatası:', err);
      alert('Rapor gönderilemedi: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div className="loading">Yükleniyor...</div>;

  if (showVoiceCall && selectedMatch) {
    return (
      <VoiceCall 
        matchId={selectedMatch.id}
        toUserId={selectedMatch.matched_user?.id}
        onClose={() => setShowVoiceCall(false)}
      />
    );
  }

  if (selectedMatch) {
    return (
      <div className="chat-modal-overlay">
        <div className="chat-modal">
          <div className="chat-modal-header">
            <button className="close-btn" onClick={() => setSelectedMatch(null)}>✕</button>
            <div className="match-actions">
              <button 
                className="btn-voice-call"
                onClick={() => setShowVoiceCall(true)}
                title="Sesli arama"
              >
                📞
              </button>
              <button 
                className="btn-end-match"
                onClick={() => { handleEndMatch(selectedMatch.id); setSelectedMatch(null); }}
                title="Eşleşmeyi bitir"
              >
                ❌
              </button>
              <button 
                className="btn-report"
                onClick={() => setShowReportForm(true)}
                title="Rapor et"
              >
                🚩
              </button>
            </div>
          </div>
          {!showReportForm ? (
            <Chat match_id={selectedMatch.id} matchedUser={selectedMatch.matched_user} />
          ) : (
            <div className="report-form">
              <h3>📋 Rapor Et</h3>
              <select value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                <option value="">Rapor nedenini seçin...</option>
                <option value="inappropriate">Uygunsuz davranış</option>
                <option value="harassment">Taciz</option>
                <option value="scam">Dolandırıcılık</option>
                <option value="fake">Sahte profil</option>
                <option value="offensive">Saldırgan içerik</option>
                <option value="other">Diğer</option>
              </select>
              <textarea 
                placeholder="Detaylı açıklama..."
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
              />
              <div className="form-actions">
                <button onClick={() => handleReportMatch(selectedMatch.id)}>Raporu Gönder</button>
                <button onClick={() => setShowReportForm(false)}>İptal</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="matches-container">
      <h1>💕 Eşleşmelerim</h1>
      
      <div className="matches-tabs">
        <button 
          className={tab === 'matches' ? 'active' : ''} 
          onClick={() => setTab('matches')}
        >
          💬 Aktif Eşleşmeler ({matchesList.length})
        </button>
        <button 
          className={tab === 'likes' ? 'active' : ''} 
          onClick={() => setTab('likes')}
        >
          ❤️ Beni Beğenenler ({likes.length})
        </button>
        <button 
          className={tab === 'pending' ? 'active' : ''} 
          onClick={() => setTab('pending')}
        >
          ⏳ Hala Beğenmediklerim ({pending.length})
        </button>
      </div>

      {tab === 'matches' && (
        <>
          {matchesList.length === 0 ? (
            <div className="card no-matches">
              <p>😔 Henüz eşleşmeniz yok</p>
              <Link to="/discover">Discover'a gitmek için tıkla</Link>
            </div>
          ) : (
            <div className="matches-grid">
              {matchesList.map((match) => (
                <div key={match.id} className="match-card">
                  <img
                    src={
                      match.matched_user?.avatar_url
                        ? `http://192.168.100.158:5000${match.matched_user.avatar_url}`
                        : 'https://via.placeholder.com/200'
                    }
                    alt={match.matched_user?.username}
                  />
                  <div className="match-info">
                    <h3>
                      {match.matched_user?.first_name} {match.matched_user?.last_name}
                    </h3>
                    <p className="match-age">{match.matched_user?.age} yaşında</p>
                    <p className="match-location">📍 {match.matched_user?.location || 'Konum belirtilmedi'}</p>
                  </div>
                  <button 
                    className="chat-link"
                    onClick={() => setSelectedMatch(match)}
                  >
                    💬 Sohbet Et
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'likes' && (
        <>
          {likes.length === 0 ? (
            <div className="card no-matches">
              <p>😔 Kimse seni henüz beğenmedi</p>
            </div>
          ) : (
            <div className="matches-grid">
              {likes.map((like) => (
                <div key={like.id} className="match-card">
                  <img
                    src={like.avatar_url ? `http://192.168.100.158:5000${like.avatar_url}` : 'https://via.placeholder.com/200'}
                    alt={like.username}
                  />
                  <div className="match-info">
                    <h3>{like.first_name} {like.last_name}</h3>
                    <p className="match-age">{like.age} yaşında</p>
                    <p className="match-location">📍 {like.location || 'Konum belirtilmedi'}</p>
                  </div>
                  <button className="like-back-btn">❤️ Beğen</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'pending' && (
        <>
          {pending.length === 0 ? (
            <div className="card no-matches">
              <p>✓ Hala beğenmedikleriniz kalmadı!</p>
            </div>
          ) : (
            <div className="matches-grid">
              {pending.map((person) => (
                <div key={person.id} className="match-card">
                  <img
                    src={person.avatar_url ? `http://192.168.100.158:5000${person.avatar_url}` : 'https://via.placeholder.com/200'}
                    alt={person.username}
                  />
                  <div className="match-info">
                    <h3>{person.first_name} {person.last_name}</h3>
                    <p className="match-age">{person.age} yaşında</p>
                    <p className="match-location">📍 {person.location || 'Konum belirtilmedi'}</p>
                  </div>
                  <div className="pending-actions">
                    <button className="btn-like">❤️</button>
                    <button className="btn-dislike">❌</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
