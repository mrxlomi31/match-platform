const bcrypt = require('bcryptjs');
const { pool } = require('./db');
require('dotenv').config();

const seedDatabase = async () => {
  try {
    console.log('Veritabanı seed verisi ekleniyor...');

    // Admin Hesabı
    const adminPassword = await bcrypt.hash('admin123456', 10);
    await pool.query(
      `INSERT INTO users (email, username, password_hash, first_name, last_name, gender, age, is_admin, terms_accepted)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING`,
      ['admin@matchplatform.com', 'admin', adminPassword, 'Admin', 'Panel', 'other', 30, true, true]
    );
    console.log('✓ Admin hesabı oluşturuldu (email: admin@matchplatform.com, şifre: admin123456)');

    // Test Kullanıcıları
    const users = [
      {
        email: 'ayse@test.com',
        username: 'ayse23',
        password: 'password123',
        first_name: 'Ayşe',
        last_name: 'Yılmaz',
        gender: 'female',
        age: 24,
        bio: 'Gezmeyi ve fotoğraf çekmeyi seviyorum',
        location: 'İstanbul',
        height: 165,
      },
      {
        email: 'mehmet@test.com',
        username: 'mehmet28',
        password: 'password123',
        first_name: 'Mehmet',
        last_name: 'Kaya',
        gender: 'male',
        age: 28,
        bio: 'Spor ve dış mekan aktiviteleri',
        location: 'İstanbul',
        height: 180,
      },
      {
        email: 'zeynep@test.com',
        username: 'zeynep25',
        password: 'password123',
        first_name: 'Zeynep',
        last_name: 'Söz',
        gender: 'female',
        age: 25,
        bio: 'Müzik öğretmeni',
        location: 'Ankara',
        height: 168,
      },
      {
        email: 'ali@test.com',
        username: 'ali31',
        password: 'password123',
        first_name: 'Ali',
        last_name: 'Demir',
        gender: 'male',
        age: 31,
        bio: 'Yazılım mühendisi',
        location: 'Ankara',
        height: 175,
      },
    ];

    for (const user of users) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await pool.query(
        `INSERT INTO users (email, username, password_hash, first_name, last_name, gender, age, bio, location, height, terms_accepted)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT DO NOTHING`,
        [
          user.email,
          user.username,
          hashedPassword,
          user.first_name,
          user.last_name,
          user.gender,
          user.age,
          user.bio,
          user.location,
          user.height,
          true,
        ]
      );
    }
    console.log(`✓ ${users.length} test kullanıcısı oluşturuldu`);

    // Test Matches
    await pool.query(
      `INSERT INTO matches (user_id_1, user_id_2, status)
       VALUES ((SELECT id FROM users WHERE username = 'ayse23'), (SELECT id FROM users WHERE username = 'mehmet28'), 'matched')
       ON CONFLICT DO NOTHING`
    );
    console.log('✓ Test match oluşturuldu');

    console.log('\n✅ Seed verisi başarıyla eklendi!\n');
    console.log('Test Hesapları:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin: admin@matchplatform.com / admin123456');
    console.log('Ayşe:  ayse@test.com / password123');
    console.log('Mehmet: mehmet@test.com / password123');
    console.log('Zeynep: zeynep@test.com / password123');
    console.log('Ali:   ali@test.com / password123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed hatası:', error);
    process.exit(1);
  }
};

seedDatabase();
