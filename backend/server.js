const express = require('express');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
const multer = require('multer');
const { body } = require('express-validator');
const path = require('path');
require('dotenv').config();

const { pool, initDb } = require('./db');
const { authMiddleware } = require('./middleware/auth');
const { adminAuth } = require('./middleware/adminAuth');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const messageRoutes = require('./routes/messages');
const ownerAdminRoutes = require('./routes/ownerAdmin');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Multer - Avatar Yükleme
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Auth Routes
app.post(
  '/api/auth/login',
  [body('email').isEmail(), body('password').isLength({ min: 6 })],
  authRoutes.login
);

app.post(
  '/api/auth/register',
  [
    body('email').isEmail(),
    body('username').isLength({ min: 3 }),
    body('password').isLength({ min: 6 }),
    body('first_name').notEmpty(),
    body('last_name').notEmpty(),
    body('gender').notEmpty(),
    body('age').isInt({ min: 18 }),
  ],
  authRoutes.register
);

app.post('/api/auth/request-password-reset', authRoutes.requestPasswordReset);
app.post('/api/auth/reset-password', authRoutes.resetPassword);

// Profile Routes
app.get('/api/profile', authMiddleware, profileRoutes.getProfile);
app.put(
  '/api/profile',
  authMiddleware,
  [
    body('first_name').optional().notEmpty(),
    body('last_name').optional().notEmpty(),
    body('age').optional().isInt(),
    body('height').optional().isInt(),
  ],
  profileRoutes.updateProfile
);

app.post('/api/profile/avatar', authMiddleware, upload.single('avatar'), profileRoutes.uploadAvatar);

app.get('/api/discover', authMiddleware, profileRoutes.getDiscoverCandidates);
app.post(
  '/api/swipe',
  authMiddleware,
  [body('swiped_user_id').isInt(), body('direction').notEmpty()],
  profileRoutes.swipe
);

app.get('/api/matches', authMiddleware, profileRoutes.getMatches);
app.get('/api/likes', authMiddleware, profileRoutes.getLikes);
app.get('/api/pending', authMiddleware, profileRoutes.getPending);
app.delete('/api/matches/:match_id/end', authMiddleware, profileRoutes.endMatch);
app.post('/api/matches/:match_id/report', authMiddleware, profileRoutes.reportMatch);

// Message Routes
app.get('/api/messages/:match_id', authMiddleware, messageRoutes.getMessages);
app.put('/api/messages/:message_id/flag', authMiddleware, messageRoutes.flagMessage);
app.delete('/api/messages/:match_id', authMiddleware, messageRoutes.clearMessages);

// Owner Admin Routes (Site Sahibi)
app.post('/api/owner/login', ownerAdminRoutes.adminLogin);
app.get('/api/owner/statistics', adminAuth, ownerAdminRoutes.getStatistics);
app.get('/api/owner/users', adminAuth, ownerAdminRoutes.getAllUsers);
app.put('/api/owner/users/:user_id/deactivate', adminAuth, ownerAdminRoutes.deactivateUser);
app.delete('/api/owner/users/:user_id/delete', adminAuth, ownerAdminRoutes.deleteUser);
app.get('/api/owner/flagged-messages', adminAuth, ownerAdminRoutes.getFlaggedMessages);
app.delete('/api/owner/messages/:message_id/delete', adminAuth, ownerAdminRoutes.deleteMessage);
app.get('/api/owner/conversations', adminAuth, ownerAdminRoutes.getAllConversations);
app.get('/api/owner/conversations/:match_id', adminAuth, ownerAdminRoutes.getConversation);
app.get('/api/owner/reports', adminAuth, ownerAdminRoutes.getAllReports);
app.get('/api/owner/reports/:report_id', adminAuth, ownerAdminRoutes.getReportDetail);

// Socket.io - Real-time Messaging & Voice Calls
const userSockets = {};
const callOffers = {};

io.on('connection', (socket) => {
  console.log('Yeni bağlantı:', socket.id);

  socket.on('user_connected', (userId) => {
    userSockets[userId] = socket.id;
    console.log(`Kullanıcı ${userId} bağlandı`);
  });

  socket.on('send_message', async (data) => {
    const { match_id, sender_id, content } = data;

    try {
      const result = await pool.query(
        'INSERT INTO messages (match_id, sender_id, content) VALUES ($1, $2, $3) RETURNING *',
        [match_id, sender_id, content]
      );

      const matchResult = await pool.query('SELECT * FROM matches WHERE id = $1', [match_id]);
      const match = matchResult.rows[0];
      const recipientId = match.user_id_1 === sender_id ? match.user_id_2 : match.user_id_1;

      if (userSockets[recipientId]) {
        io.to(userSockets[recipientId]).emit('receive_message', result.rows[0]);
      }

      socket.emit('message_sent', result.rows[0]);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  // Sesli Arama Signaling
  socket.on('call_initiate', (data) => {
    const { from_user_id, to_user_id, offer } = data;
    
    if (userSockets[to_user_id]) {
      callOffers[`${from_user_id}-${to_user_id}`] = offer;
      io.to(userSockets[to_user_id]).emit('incoming_call', {
        from_user_id,
        offer
      });
    }
  });

  socket.on('call_answer', (data) => {
    const { from_user_id, to_user_id, answer } = data;
    
    if (userSockets[from_user_id]) {
      io.to(userSockets[from_user_id]).emit('call_answered', {
        to_user_id,
        answer
      });
    }
  });

  socket.on('ice_candidate', (data) => {
    const { to_user_id, candidate } = data;
    
    if (userSockets[to_user_id]) {
      io.to(userSockets[to_user_id]).emit('ice_candidate', candidate);
    }
  });

  socket.on('call_reject', (data) => {
    const { from_user_id } = data;
    
    if (userSockets[from_user_id]) {
      io.to(userSockets[from_user_id]).emit('call_rejected');
    }
  });

  socket.on('call_end', (data) => {
    const { to_user_id } = data;
    
    if (userSockets[to_user_id]) {
      io.to(userSockets[to_user_id]).emit('call_ended');
    }
  });

  socket.on('disconnect', () => {
    for (const [userId, socketId] of Object.entries(userSockets)) {
      if (socketId === socket.id) {
        delete userSockets[userId];
        console.log(`Kullanıcı ${userId} bağlantısı kesildi`);
      }
    }
  });
});

// Server başlat
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await initDb();
    server.listen(PORT, () => {
      console.log(`✓ Sunucu ${PORT} portunda çalışıyor`);
    });
  } catch (error) {
    console.error('Sunucu başlatılamadı:', error);
    process.exit(1);
  }
};

startServer();
