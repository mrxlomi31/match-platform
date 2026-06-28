const bcrypt = require('bcryptjs');
const { pool } = require('./db');

(async () => {
  try {
    console.log('Passwords being rehashed...');
    
    // Hash new passwords
    const adminHash = await bcrypt.hash('1234', 10);
    const userHash = await bcrypt.hash('password123', 10);
    
    // Update admin
    await pool.query('UPDATE users SET password_hash = $1 WHERE username = $2', [adminHash, 'admin']);
    console.log('OK - Admin password updated (1234)');
    
    // Update test users
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [userHash, 'ayse@test.com']);
    console.log('OK - ayse@test.com password updated (password123)');
    
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [userHash, 'mehmet@test.com']);
    console.log('OK - mehmet@test.com password updated (password123)');
    
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [userHash, 'zeynep@test.com']);
    console.log('OK - zeynep@test.com password updated (password123)');
    
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [userHash, 'ali@test.com']);
    console.log('OK - ali@test.com password updated (password123)');
    
    console.log('\nAll passwords updated successfully!');
    
    // Verify
    console.log('\n=== Verification ===');
    const admin = await pool.query('SELECT password_hash FROM users WHERE username = $1', ['admin']);
    const adminMatch = await bcrypt.compare('1234', admin.rows[0].password_hash);
    console.log('Admin (1234):', adminMatch ? 'PASS' : 'FAIL');
    
    const ayse = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['ayse@test.com']);
    const ayseMatch = await bcrypt.compare('password123', ayse.rows[0].password_hash);
    console.log('Ayse (password123):', ayseMatch ? 'PASS' : 'FAIL');
    
    process.exit(0);
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
