import React, { useState, useEffect } from 'react';
import api from '../api';
import './Discover.css';

export default function Discover() {
  const [candidates, setCandidates] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/discover?limit=20');
      setCandidates(res.data);
      setCurrentIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (direction) => {
    if (currentIndex >= candidates.length) return;

    const swiped_user_id = candidates[currentIndex].id;

    try {
      const res = await api.post('/swipe', { swiped_user_id, direction });
      if (res.data.matched) {
        alert('🎉 Eşleşme oluşturuldu!');
      }
      setCurrentIndex(currentIndex + 1);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="loading">Yükleniyor...</div>;

  if (currentIndex >= candidates.length) {
    return (
      <div className="discover-container">
        <div className="card">
          <h2>😔 Tüm adayları gördünüz!</h2>
          <button onClick={fetchCandidates}>Yeniden Başla</button>
        </div>
      </div>
    );
  }

  const candidate = candidates[currentIndex];

  return (
    <div className="discover-container">
      <div className="card candidate-card">
        <div className="candidate-image">
          {candidate.avatar_url ? (
            <img src={`http://localhost:5000${candidate.avatar_url}`} alt={candidate.username} />
          ) : (
            <div className="placeholder">No Image</div>
          )}
        </div>
        <div className="candidate-info">
          <h2>
            {candidate.first_name} {candidate.last_name}, {candidate.age}
          </h2>
          <p className="bio">{candidate.bio || 'Bio henüz eklenmedi'}</p>
          <p>
            📍 {candidate.location} | 📏 {candidate.height || 'Bilgi yok'} cm
          </p>
        </div>
        <div className="swipe-buttons">
          <button className="dislike" onClick={() => handleSwipe('dislike')}>
            ❌ Beğenme
          </button>
          <button className="like" onClick={() => handleSwipe('like')}>
            ❤️ Beğen
          </button>
        </div>
      </div>
    </div>
  );
}
