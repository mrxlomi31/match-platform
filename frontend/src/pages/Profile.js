import React, { useState, useEffect } from 'react';
import api from '../api';
import './Profile.css';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/profile');
      setProfile(res.data);
      setForm(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const res = await api.put('/profile', form);
      setProfile(res.data);
      setEditing(false);
      setSuccess('Profil güncellendi!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await api.post('/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile({ ...profile, avatar_url: res.data.avatar_url });
      setSuccess('Avatar güncellendi!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  if (!profile) return <div className="loading">Yükleniyor...</div>;

  return (
    <div className="profile-container">
      <div className="card profile-card">
        <h1>👤 Profilim</h1>
        {success && <div className="success">{success}</div>}

        <div className="avatar-section">
          <img
            src={
              profile.avatar_url
                ? `http://localhost:5000${profile.avatar_url}`
                : 'https://via.placeholder.com/150'
            }
            alt="Avatar"
          />
          <input type="file" onChange={handleAvatarUpload} accept="image/*" />
        </div>

        {!editing ? (
          <div className="profile-display">
            <p>
              <strong>Ad:</strong> {profile.first_name} {profile.last_name}
            </p>
            <p>
              <strong>Email:</strong> {profile.email}
            </p>
            <p>
              <strong>Yaş:</strong> {profile.age}
            </p>
            <p>
              <strong>Boy:</strong> {profile.height} cm
            </p>
            <p>
              <strong>Bio:</strong> {profile.bio || 'Henüz eklenmedi'}
            </p>
            <p>
              <strong>Konum:</strong> {profile.location}
            </p>
            <button onClick={() => setEditing(true)}>✏️ Düzenle</button>
          </div>
        ) : (
          <form className="profile-form" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
            <input
              type="text"
              name="first_name"
              placeholder="Adı"
              value={form.first_name || ''}
              onChange={handleChange}
            />
            <input
              type="text"
              name="last_name"
              placeholder="Soyadı"
              value={form.last_name || ''}
              onChange={handleChange}
            />
            <input
              type="number"
              name="age"
              placeholder="Yaş"
              value={form.age || ''}
              onChange={handleChange}
            />
            <input
              type="number"
              name="height"
              placeholder="Boy (cm)"
              value={form.height || ''}
              onChange={handleChange}
            />
            <input
              type="text"
              name="location"
              placeholder="Konum"
              value={form.location || ''}
              onChange={handleChange}
            />
            <textarea
              name="bio"
              placeholder="Bio (250 karakter)"
              value={form.bio || ''}
              onChange={handleChange}
              maxLength={250}
              rows={4}
            />
            <div className="form-buttons">
              <button type="submit">💾 Kaydet</button>
              <button type="button" onClick={() => setEditing(false)}>
                ❌ İptal
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
