const { pool } = require('../db');

// Sohbetleri Getir
exports.getMessages = async (req, res) => {
  try {
    const { match_id } = req.params;
    const { limit = 50 } = req.query;

    // Match'in mevcut kullanıcıya ait olduğunu kontrol et
    const matchCheck = await pool.query(
      'SELECT * FROM matches WHERE id = $1 AND (user_id_1 = $2 OR user_id_2 = $2)',
      [match_id, req.user.id]
    );

    if (matchCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Yetkilendirme hatası' });
    }

    const result = await pool.query(
      `SELECT m.*, u.username FROM messages m 
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.match_id = $1 
       ORDER BY m.created_at DESC LIMIT $2`,
      [match_id, limit]
    );

    res.json(result.rows.reverse());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Sohbeti Bayrakla (+18 Filtresi)
exports.flagMessage = async (req, res) => {
  try {
    const { message_id } = req.params;

    const result = await pool.query(
      'UPDATE messages SET is_flagged = true WHERE id = $1 RETURNING *',
      [message_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Mesaj bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Sohbet Geçmişini Temizle
exports.clearMessages = async (req, res) => {
  try {
    const { match_id } = req.params;

    const matchCheck = await pool.query(
      'SELECT * FROM matches WHERE id = $1 AND (user_id_1 = $2 OR user_id_2 = $2)',
      [match_id, req.user.id]
    );

    if (matchCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Yetkilendirme hatası' });
    }

    await pool.query('DELETE FROM messages WHERE match_id = $1', [match_id]);

    res.json({ message: 'Sohbet geçmişi temizlendi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
