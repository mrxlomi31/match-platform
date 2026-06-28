const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { validationResult } = require('express-validator');

// Giriş
exports.login = async (req, res) => {
  try {
    console.log('=== LOGIN REQUEST ===');
    console.log('IP:', req.ip);
    console.log('Body:', req.body);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    console.log('Email:', email, 'Password length:', password?.length);
    
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    console.log('User found:', result.rows.length > 0);

    if (result.rows.length === 0) {
      console.log('User not found for email:', email);
      return res.status(401).json({ error: 'Email veya şifre hatalı' });
    }

    const user = result.rows[0];
    console.log('User ID:', user.id, 'Email:', user.email);
    
    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    console.log('Password match:', passwordMatch);

    if (!passwordMatch) {
      console.log('Password mismatch for user:', email);
      return res.status(401).json({ error: 'Email veya şifre hatalı' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.status === 'admin' ? 'admin' : 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('Login successful for user:', email);
    res.json({ token, user: { id: user.id, email: user.email, username: user.username } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Hesap Açma
exports.register = async (req, res) => {
  try {
    console.log('=== REGISTER REQUEST ===');
    console.log('Body:', req.body);
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, username, password, first_name, last_name, gender, age, messages_readable } = req.body;

    // Email veya username zaten var mı?
    const existing = await pool.query(
      'SELECT * FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existing.rows.length > 0) {
      console.log('Email or username already exists');
      return res.status(400).json({ error: 'Email veya username zaten kullanılıyor' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const messagesReadable = messages_readable !== false;

    const result = await pool.query(
      `INSERT INTO users (email, username, password_hash, first_name, last_name, gender, age, terms_accepted, messages_readable)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, email, username`,
      [email, username, hashedPassword, first_name, last_name, gender, age, true, messagesReadable]
    );

    console.log('User registered successfully:', email);

    const token = jwt.sign(
      { id: result.rows[0].id, email: result.rows[0].email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: result.rows[0] });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Şifre Sıfırlama Talebinde Bulun
exports.requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.json({ message: 'Email adresine şifre sıfırlama linki gönderildi' });
    }

    const token = jwt.sign({ id: result.rows[0].id }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    const expiresAt = new Date(Date.now() + 3600000);
    await pool.query(
      'INSERT INTO password_resets (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [result.rows[0].id, token, expiresAt]
    );

    res.json({ message: 'Email adresine şifre sıfırlama linki gönderildi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Şifre Sıfırla
exports.resetPassword = async (req, res) => {
  try {
    const { token, new_password } = req.body;

    const result = await pool.query(
      'SELECT * FROM password_resets WHERE token = $1 AND used = false AND expires_at > NOW()',
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Geçersiz veya süresi dolmuş token' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);
    const resetRecord = result.rows[0];

    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      hashedPassword,
      resetRecord.user_id,
    ]);

    await pool.query('UPDATE password_resets SET used = true WHERE id = $1', [
      resetRecord.id,
    ]);

    res.json({ message: 'Şifre başarıyla sıfırlandı' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
