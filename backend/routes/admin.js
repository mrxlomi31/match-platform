const { pool } = require('../db');

// İstatistikler
exports.getStatistics = async (req, res) => {
  try {
    // Toplam üye sayısı
    const totalUsers = await pool.query('SELECT COUNT(*) FROM users WHERE status = $1', [
      'active',
    ]);

    // Cinsiyete göre dağılım
    const genderStats = await pool.query(
      'SELECT gender, COUNT(*) FROM users WHERE status = $1 GROUP BY gender',
      ['active']
    );

    // En çok eşleşme yapan alanlar
    const topAreas = await pool.query(`
      SELECT location, COUNT(*) as match_count FROM matches 
      LEFT JOIN users ON matches.user_id_1 = users.id
      WHERE matches.status = 'matched'
      GROUP BY location
      ORDER BY match_count DESC
      LIMIT 10
    `);

    // Flagged Mesajlar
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

// Tüm Üyeler (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      'SELECT id, username, email, gender, age, location, status, created_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Kullanıcıyı Deaktive Et (Admin)
exports.deactivateUser = async (req, res) => {
  try {
    const { user_id } = req.params;

    const result = await pool.query('UPDATE users SET status = $1 WHERE id = $2 RETURNING *', [
      'inactive',
      user_id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    // Admin log
    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_user_id) VALUES ($1, $2, $3)',
      [req.user.id, 'DEACTIVATE_USER', user_id]
    );

    res.json({ message: 'Kullanıcı deaktive edildi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Flagged Mesajları Getir
exports.getFlaggedMessages = async (req, res) => {
  try {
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
