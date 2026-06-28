import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';
import './Chat.css';

let socket = null;

export default function Chat({ match_id: propMatchId, matchedUser }) {
  const { match_id: paramMatchId } = useParams();
  const matchId = propMatchId || paramMatchId;
  
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const user = JSON.parse(localStorage.getItem('user'));
  const messagesEndRef = useRef(null);

  // Socket bağlantısı kur (sadece bir kez)
  useEffect(() => {
    if (!socket) {
      socket = io('http://192.168.100.158:5000');
      socket.emit('user_connected', user.id);
    }
  }, [user.id]);

  // Mesajları yükle ve event listener'ları kur
  useEffect(() => {
    if (!matchId) return;
    
    fetchMessages();

    const handleReceiveMessage = (newMessage) => {
      console.log('Yeni mesaj alındı:', newMessage);
      setMessages((prev) => [...prev, newMessage]);
    };

    const handleMessageSent = (sentMessage) => {
      console.log('Mesaj gönderildi:', sentMessage);
      setMessages((prev) => [...prev, sentMessage]);
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_sent', handleMessageSent);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_sent', handleMessageSent);
    };
  }, [matchId, user.id]);

  // Mesajlar güncellenince en sona scroll et
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/messages/${matchId}`);
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    console.log('Mesaj gönderiliyor:', message);

    socket.emit('send_message', {
      match_id: parseInt(matchId),
      sender_id: user.id,
      content: message,
    });

    setMessage('');
  };

  if (loading) return <div className="loading">Sohbet yükleniyor...</div>;

  return (
    <div className="chat-container">
      <div className="chat-box">
        <div className="chat-header-info">
          {matchedUser && (
            <p className="other-user-name">
              <strong>{matchedUser.first_name} {matchedUser.last_name}</strong>
              {matchedUser.location && <span className="location"> - {matchedUser.location}</span>}
            </p>
          )}
        </div>
        <div className="messages">
          {messages.length === 0 ? (
            <div className="no-messages">Henuz sohbet baslamadi</div>
          ) : (
            <>
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`message ${msg.sender_id === user.id ? 'own' : 'other'}`}
                >
                  <p>{msg.content}</p>
                  <small>{new Date(msg.created_at).toLocaleTimeString('tr-TR')}</small>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
        <form onSubmit={handleSendMessage} className="message-form">
          <input
            type="text"
            placeholder="Mesaj yazin..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            autoFocus
          />
          <button type="submit">Gonder</button>
        </form>
      </div>
    </div>
  );
}
