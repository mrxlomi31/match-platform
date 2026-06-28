const { adminAuth, adminUsername, adminPassword } = require('../middleware/adminAuth');

// Admin Giriş
exports.adminLogin = (req, res) => {
  try {
    const { username, password } = req.body;

    if (username === adminUsername && password === adminPassword) {
      const token = Buffer.from(JSON.stringify({ type: 'admin', username })).toString('base64');
      res.json({ token, message: 'Admin girişi başarılı' });
    } else {
      res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// İstatistikler
exports.getStatistics = async (req, res) => {
  try {
    const { pool } = require('../db');

    const totalUsers = await pool.query('SELECT COUNT(*) FROM users WHERE status = $1', ['active']);
    const genderStats = await pool.query(
      'SELECT gender, COUNT(*) FROM users WHERE status = $1 GROUP BY gender',
      ['active']
    );
    const topAreas = await pool.query(`
      SELECT location, COUNT(*) as match_count FROM matches 
      LEFT JOIN users ON matches.user_id_1 = users.id
      WHERE matches.status = 'matched'
      GROUP BY location
      ORDER BY match_count DESC
      LIMIT 10
    `);
    const flaggedMessages = await pool.query(
      'SELECT COUNT(*) FROM messages WHERE is_flagged = true'
    );

    res.json({
      total_users: parseInt(totalUsers.rows[0].count),
      gender_distribution: genderStats.rows,
      top_areas: topAreas.rows,
      flagged_messages: parseInt(flaggedMessages.rows[0].count),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Tüm Üyeler
exports.getAllUsers = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      'SELECT id, username, email, gender, age, location, status, messages_readable, created_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Kullanıcıyı Deaktive Et
exports.deactivateUser = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { user_id } = req.params;

    const result = await pool.query('UPDATE users SET status = $1 WHERE id = $2 RETURNING *', [
      'inactive',
      user_id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    res.json({ message: 'Kullanıcı deaktive edildi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Flagged Mesajları Getir
exports.getFlaggedMessages = async (req, res) => {
  try {
    const { pool } = require('../db');
    
    const result = await pool.query(`
      SELECT m.*, u.username FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.is_flagged = true
      ORDER BY m.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Kullanıcı Sil
exports.deleteUser = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { user_id } = req.params;

    await pool.query('DELETE FROM users WHERE id = $1', [user_id]);

    res.json({ message: 'Kullanıcı silindi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Mesajı Sil
exports.deleteMessage = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { message_id } = req.params;

    await pool.query('DELETE FROM messages WHERE id = $1', [message_id]);

    res.json({ message: 'Mesaj silindi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Tüm Sohbetleri Getir
exports.getAllConversations = async (req, res) => {
  try {
    const { pool } = require('../db');

    const result = await pool.query(`
      SELECT 
        m.match_id,
        mt.user_id_1,
        mt.user_id_2,
        u1.username as user1_username,
        u1.first_name as user1_first_name,
        u1.last_name as user1_last_name,
        u1.messages_readable as user1_messages_readable,
        u2.username as user2_username,
        u2.first_name as user2_first_name,
        u2.last_name as user2_last_name,
        u2.messages_readable as user2_messages_readable,
        COUNT(m.id) as message_count,
        MAX(m.created_at) as last_message_time
      FROM matches mt
      LEFT JOIN messages m ON mt.id = m.match_id
      LEFT JOIN users u1 ON mt.user_id_1 = u1.id
      LEFT JOIN users u2 ON mt.user_id_2 = u2.id
      WHERE m.id IS NOT NULL
      GROUP BY m.match_id, mt.id, mt.user_id_1, mt.user_id_2, u1.id, u2.id
      ORDER BY last_message_time DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Belirli Sohbeti Getir
exports.getConversation = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { match_id } = req.params;

    const matchResult = await pool.query('SELECT * FROM matches WHERE id = $1', [match_id]);
    if (matchResult.rows.length === 0) {
      return res.status(404).json({ error: 'Match bulunamadı' });
    }

    const match = matchResult.rows[0];
    
    const usersResult = await pool.query(
      'SELECT messages_readable FROM users WHERE id = $1 OR id = $2',
      [match.user_id_1, match.user_id_2]
    );

    const canReadMessages = usersResult.rows.every(u => u.messages_readable);

    if (!canReadMessages) {
      return res.status(403).json({ 
        error: 'Bu sohbetin mesajları gizli tutulmuştur',
        restricted: true 
      });
    }

    const result = await pool.query(`
      SELECT 
        m.id,
        m.content,
        m.created_at,
        u.username,
        u.first_name,
        u.last_name,
        u.avatar_url,
        m.sender_id
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.match_id = $1
      ORDER BY m.created_at ASC
    `, [match_id]);

    res.json({
      match_id,
      user_id_1: match.user_id_1,
      user_id_2: match.user_id_2,
      messages: result.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Tüm Raporları Getir
exports.getAllReports = async (req, res) => {
  try {
    const { pool } = require('../db');

    const result = await pool.query(`
      SELECT 
        r.id,
        r.reason,
        r.description,
        r.status,
        r.created_at,
        u1.username as reporter_username,
        u1.first_name as reporter_first_name,
        u2.username as reported_username,
        u2.first_name as reported_first_name
      FROM reports r
      LEFT JOIN users u1 ON r.reporter_id = u1.id
      LEFT JOIN users u2 ON r.reported_user_id = u2.id
      ORDER BY r.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Rapor Detayı Getir
exports.getReportDetail = async (req, res) => {
  try {
    const { pool } = require('../db');
    const { report_id } = req.params;

    const result = await pool.query(`
      SELECT 
        r.id,
        r.reason,
        r.description,
        r.reported_messages,
        r.status,
        r.created_at,
        u1.id as reporter_id,
        u1.username as reporter_username,
        u2.id as reported_id,
        u2.username as reported_username
      FROM reports r
      LEFT JOIN users u1 ON r.reporter_id = u1.id
      LEFT JOIN users u2 ON r.reported_user_id = u2.id
      WHERE r.id = $1
    `, [report_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Rapor bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
