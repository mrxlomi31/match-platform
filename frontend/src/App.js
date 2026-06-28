import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Discover from './pages/Discover';
import Profile from './pages/Profile';
import Matches from './pages/Matches';
import Chat from './pages/Chat';
import Rules from './pages/Rules';
import OwnerAdminLogin from './pages/OwnerAdminLogin';
import OwnerAdminPanel from './pages/OwnerAdminPanel';
import './App.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    const handleStorageChange = () => {
      const newToken = localStorage.getItem('token');
      setToken(newToken);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
  };

  const isLoggedIn = !!token;

  return (
    <Router>
      {isLoggedIn && (
        <nav className="navbar">
          <div className="nav-container">
            <Link to="/" className="nav-logo">
              Match Platform
            </Link>
            <ul className="nav-menu">
              <li>
                <Link to="/discover">Discover</Link>
              </li>
              <li>
                <Link to="/matches">Eslemeler</Link>
              </li>
              <li>
                <Link to="/profile">Profil</Link>
              </li>
              <li>
                <button className="logout-btn" onClick={handleLogout}>
                  Cikis Yap
                </button>
              </li>
            </ul>
          </div>
        </nav>
      )}

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/owner-admin-login" element={<OwnerAdminLogin />} />

        {/* Protected Routes */}
        {isLoggedIn ? (
          <>
            <Route path="/discover" element={<Discover />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/chat/:match_id" element={<Chat />} />
            <Route path="/" element={<Navigate to="/discover" />} />
          </>
        ) : (
          <>
            <Route path="/" element={<Navigate to="/login" />} />
          </>
        )}

        {/* Owner Admin Routes */}
        <Route path="/owner-admin" element={<OwnerAdminPanel />} />
      </Routes>
    </Router>
  );
}

export default App;
