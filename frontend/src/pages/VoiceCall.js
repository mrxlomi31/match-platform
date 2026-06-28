import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './VoiceCall.css';

let socket = null;

export default function VoiceCall({ matchId, toUserId, onClose }) {
  const [callState, setCallState] = useState('idle');
  const [error, setError] = useState('');
  const localAudioRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (!socket) {
      socket = io('http://192.168.100.158:5000');
    }

    socket.on('incoming_call', handleIncomingCall);
    socket.on('call_answered', handleCallAnswered);
    socket.on('call_rejected', handleCallRejected);
    socket.on('call_ended', handleCallEnded);
    socket.on('ice_candidate', handleIceCandidate);

    return () => {
      socket.off('incoming_call', handleIncomingCall);
      socket.off('call_answered', handleCallAnswered);
      socket.off('call_rejected', handleCallRejected);
      socket.off('call_ended', handleCallEnded);
      socket.off('ice_candidate', handleIceCandidate);
    };
  }, []);

  const handleIncomingCall = async (data) => {
    console.log('Gelen arama:', data);
    setCallState('ringing');
    if (window.confirm('Sesli arama geldi. Kabul ediyor musunuz?')) {
      await answerCall(data.offer);
    } else {
      socket.emit('call_reject', { from_user_id: data.from_user_id });
    }
  };

  const handleCallAnswered = async (data) => {
    console.log('Arama kabul edildi:', data);
    setCallState('connected');
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
    }
  };

  const handleCallRejected = () => {
    console.log('Arama reddedildi');
    setCallState('ended');
    setError('Arama reddedildi');
    setTimeout(onClose, 2000);
  };

  const handleCallEnded = () => {
    console.log('Arama sona erdi');
    setCallState('ended');
    cleanup();
    setTimeout(onClose, 2000);
  };

  const handleIceCandidate = (candidate) => {
    console.log('ICE candidate alındı');
    if (peerConnectionRef.current && candidate) {
      peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(err => 
        console.error('ICE candidate hatası:', err)
      );
    }
  };

  const cleanup = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
  };

  const startCall = async () => {
    try {
      setCallState('connecting');
      console.log('Arama başlatılıyor, hedef kullanıcı:', toUserId);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      localAudioRef.current.srcObject = stream;

      const configuration = {
        iceServers: [
          { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
        ]
      };

      peerConnectionRef.current = new RTCPeerConnection(configuration);

      stream.getTracks().forEach(track => {
        peerConnectionRef.current.addTrack(track, stream);
      });

      peerConnectionRef.current.ontrack = (event) => {
        console.log('Uzak stream alındı');
        remoteAudioRef.current.srcObject = event.streams[0];
      };

      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('ICE candidate gönderiliyor');
          socket.emit('ice_candidate', {
            to_user_id: toUserId,
            candidate: event.candidate
          });
        }
      };

      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);

      console.log('Offer gönderiliyor');
      socket.emit('call_initiate', {
        from_user_id: user.id,
        to_user_id: toUserId,
        offer: offer
      });

      setCallState('ringing');
    } catch (err) {
      setError('Mikrofon erişim hatası: ' + err.message);
      console.error(err);
      cleanup();
    }
  };

  const answerCall = async (offer) => {
    try {
      setCallState('connecting');

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      localAudioRef.current.srcObject = stream;

      const configuration = {
        iceServers: [
          { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
        ]
      };

      peerConnectionRef.current = new RTCPeerConnection(configuration);

      stream.getTracks().forEach(track => {
        peerConnectionRef.current.addTrack(track, stream);
      });

      peerConnectionRef.current.ontrack = (event) => {
        console.log('Uzak stream alındı');
        remoteAudioRef.current.srcObject = event.streams[0];
      };

      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('ice_candidate', {
            to_user_id: toUserId,
            candidate: event.candidate
          });
        }
      };

      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);

      console.log('Answer gönderiliyor');
      socket.emit('call_answer', {
        from_user_id: user.id,
        to_user_id: toUserId,
        answer: answer
      });

      setCallState('connected');
    } catch (err) {
      setError('Arama başlatma hatası: ' + err.message);
      console.error(err);
      cleanup();
    }
  };

  const endCall = () => {
    socket.emit('call_end', { to_user_id: toUserId });
    cleanup();
    setCallState('ended');
    setTimeout(onClose, 1000);
  };

  return (
    <div className="voice-call-container">
      <div className="voice-call-box">
        <h3>📞 Sesli Arama</h3>
        
        <div className="call-status">
          {callState === 'idle' && <p>Hazır</p>}
          {callState === 'connecting' && <p>⏳ Bağlanıyor...</p>}
          {callState === 'ringing' && <p>📱 Çalıyor...</p>}
          {callState === 'connected' && <p>✅ Bağlandı</p>}
          {callState === 'ended' && <p>❌ Sona erdi</p>}
        </div>

        {error && <div className="error">{error}</div>}

        <div className="audio-elements">
          <audio ref={localAudioRef} autoPlay muted></audio>
          <audio ref={remoteAudioRef} autoPlay></audio>
        </div>

        <div className="call-buttons">
          {callState === 'idle' && (
            <button className="btn-start-call" onClick={startCall}>
              📞 Aramayı Başlat
            </button>
          )}
          {(callState === 'ringing' || callState === 'connected') && (
            <button className="btn-end-call" onClick={endCall}>
              ❌ Aramayı Sonlandır
            </button>
          )}
        </div>

        <button className="btn-close" onClick={onClose}>Kapat</button>
      </div>
    </div>
  );
}
