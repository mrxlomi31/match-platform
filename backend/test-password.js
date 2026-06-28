const bcrypt = require('bcryptjs');
const { pool } = require('./db');

(async () => {
  try {
    console.log('=== Password Hash Test ===');
    
    // Test password hash
    const password = 'password123';
    const hash = await bcrypt.hash(password, 10);
    const match = await bcrypt.compare(password, hash);
    console.log('BCrypt test (password123):', match ? 'OK' : 'FAIL');
    
    // Check admin user
    console.log('\n=== Admin User ===');
    const admin = await pool.query('SELECT id, username, password_hash FROM users WHERE username = $1', ['admin']);
    if (admin.rows.length > 0) {
      console.log('Admin exists: YES');
      const adminMatch = await bcrypt.compare('1234', admin.rows[0].password_hash);
      console.log('Admin password "1234" match:', adminMatch ? 'OK' : 'FAIL');
    } else {
      console.log('Admin user NOT FOUND');
    }
    
    // Check test user
    console.log('\n=== Test User (ayse@test.com) ===');
    const ayse = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', ['ayse@test.com']);
    if (ayse.rows.length > 0) {
      console.log('Ayse exists: YES');
      const ayseMatch = await bcrypt.compare('password123', ayse.rows[0].password_hash);
      console.log('Ayse password "password123" match:', ayseMatch ? 'OK' : 'FAIL');
    } else {
      console.log('Ayse user NOT FOUND');
    }
    
    console.log('\n=== All Users ===');
    const all = await pool.query('SELECT id, email, username FROM users LIMIT 10');
    all.rows.forEach(u => console.log(`- ${u.id}: ${u.email} (${u.username})`));
    
    process.exit(0);
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
