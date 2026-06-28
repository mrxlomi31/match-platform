const { pool } = require('../db');
const { validationResult } = require('express-validator');

// Profili Getir
exports.getProfile = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Profili Güncelle
exports.updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { first_name, last_name, age, height, bio, location, max_distance, gender } = req.body;

    const result = await pool.query(
      `UPDATE users SET first_name = $1, last_name = $2, age = $3, height = $4, bio = $5, 
       location = $6, max_distance = $7, gender = $8, updated_at = NOW() WHERE id = $9 RETURNING *`,
      [first_name, last_name, age, height, bio, location, max_distance, gender, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Avatar Yükle
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Dosya gerekli' });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const result = await pool.query(
      'UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2 RETURNING avatar_url',
      [avatarUrl, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eşleşme Adaylarını Getir (Discover) - Cinsiyet filtresi YOK, herkes herkesle eşleşebilir
exports.getDiscoverCandidates = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Zaten beğenilen/reddedilen kullanıcıları al
    const swipesResult = await pool.query(
      'SELECT swiped_user_id FROM swipes WHERE user_id = $1',
      [req.user.id]
    );
    const swipedUserIds = swipesResult.rows.map((r) => r.swiped_user_id);

    // Filtrelenmiş adaylar - KENDİ DIŞINDA HERKES
    let query = `
      SELECT * FROM users 
      WHERE id != $1
      AND status = 'active'
    `;
    const params = [req.user.id];

    if (swipedUserIds.length > 0) {
      query += ` AND id NOT IN (${swipedUserIds.map((_, i) => `$${i + 2}`).join(',')})`;
      swipedUserIds.forEach((id) => params.push(id));
    }

    query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Beğen/Reddet
exports.swipe = async (req, res) => {
  try {
    const { swiped_user_id, direction } = req.body;

    if (!['like', 'dislike'].includes(direction)) {
      return res.status(400).json({ error: 'direction geçersiz (like veya dislike)' });
    }

    // Swipe'ı kaydet
    await pool.query(
      'INSERT INTO swipes (user_id, swiped_user_id, direction) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [req.user.id, swiped_user_id, direction]
    );

    // Karşılıklı beğeni kontrol et (match oluştur)
    if (direction === 'like') {
      const reciprocalSwipe = await pool.query(
        'SELECT * FROM swipes WHERE user_id = $1 AND swiped_user_id = $2 AND direction = $3',
        [swiped_user_id, req.user.id, 'like']
      );

      if (reciprocalSwipe.rows.length > 0) {
        // Match oluştur
        const user_id_1 = Math.min(req.user.id, swiped_user_id);
        const user_id_2 = Math.max(req.user.id, swiped_user_id);

        await pool.query(
          'INSERT INTO matches (user_id_1, user_id_2, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [user_id_1, user_id_2, 'matched']
        );

        return res.json({ message: 'Eşleşme oluşturuldu!', matched: true });
      }
    }

    res.json({ message: 'Swipe kaydedildi', matched: false });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eşleşmeleri Getir
exports.getMatches = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.*, 
              CASE WHEN m.user_id_1 = $1 THEN u2.* ELSE u1.* END as matched_user
       FROM matches m
       LEFT JOIN users u1 ON m.user_id_1 = u1.id
       LEFT JOIN users u2 ON m.user_id_2 = u2.id
       WHERE (m.user_id_1 = $1 OR m.user_id_2 = $1) AND m.status = 'matched' AND m.ended_at IS NULL`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Beni Beğenenler (Hala Yanıt Vermeyenler)
exports.getLikes = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT u.id, u.username, u.first_name, u.last_name, u.age, u.avatar_url, u.bio, u.location
       FROM swipes s
       LEFT JOIN users u ON s.user_id = u.id
       WHERE s.swiped_user_id = $1 AND s.direction = 'like'
       AND s.user_id NOT IN (
         SELECT swiped_user_id FROM swipes 
         WHERE user_id = $1 AND direction = 'like'
       )
       AND u.status = 'active'
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Hala Beğenmediklerim
exports.getPending = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT u.id, u.username, u.first_name, u.last_name, u.age, u.avatar_url, u.bio, u.location
       FROM users u
       LEFT JOIN swipes s ON u.id = s.swiped_user_id
       WHERE s.user_id = $1 
       AND NOT EXISTS (
         SELECT 1 FROM swipes s2
         WHERE s2.user_id = $1 AND s2.swiped_user_id = u.id AND s2.direction IS NOT NULL
       )
       AND u.status = 'active'
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Match Bitir
exports.endMatch = async (req, res) => {
  try {
    const { match_id } = req.params;

    const result = await pool.query(
      'UPDATE matches SET ended_at = NOW(), status = $1 WHERE id = $2 AND (user_id_1 = $3 OR user_id_2 = $3) RETURNING *',
      ['ended', match_id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Match bulunamadı' });
    }

    res.json({ message: 'Match sonlandırıldı' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Match Rapor Et
exports.reportMatch = async (req, res) => {
  try {
    const match_id = parseInt(req.params.match_id);
    const { reason, description } = req.body;

    console.log('Report initiated - Match ID:', match_id, 'Reporter ID:', req.user.id);

    // Match'i al
    const matchResult = await pool.query('SELECT * FROM matches WHERE id = $1', [match_id]);
    console.log('Match query result:', matchResult.rows.length);
    
    if (matchResult.rows.length === 0) {
      console.log('Match not found. ID:', match_id);
      return res.status(404).json({ error: 'Match bulunamadı', match_id });
    }

    const match = matchResult.rows[0];
    const reported_user_id = match.user_id_1 === req.user.id ? match.user_id_2 : match.user_id_1;

    console.log('Match found. Reported user:', reported_user_id);

    // Mesajları getir
    const messagesResult = await pool.query(
      'SELECT * FROM messages WHERE match_id = $1 ORDER BY created_at',
      [match_id]
    );

    // Raporu kaydet
    const reportResult = await pool.query(
      `INSERT INTO reports (reporter_id, reported_user_id, match_id, reason, description, reported_messages, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [req.user.id, reported_user_id, match_id, reason, description, JSON.stringify(messagesResult.rows), 'pending']
    );

    console.log('Report saved. Report ID:', reportResult.rows[0].id);
    res.json({ message: 'Rapor başarıyla gönderildi', report_id: reportResult.rows[0].id });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: error.message });
  }
};
