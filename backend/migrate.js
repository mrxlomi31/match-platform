const { pool } = require('./db');
require('dotenv').config();

const migrate = async () => {
  const client = await pool.connect();
  try {
    console.log('Veritabanı migrate ediliyor...');
    
    // reports tablosu ekle
    await client.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id SERIAL PRIMARY KEY,
        reporter_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reported_user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        match_id INT REFERENCES matches(id) ON DELETE SET NULL,
        reason VARCHAR(255) NOT NULL,
        description TEXT,
        reported_messages JSONB,
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    
    // match duration ekle
    await client.query(`
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS ended_at TIMESTAMP;
    `);

    // match status güncellensin
    await client.query(`
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS end_reason VARCHAR(50);
    `);
    
    console.log('✓ Reports tablosu ve alanları eklendi');
    process.exit(0);
  } catch (error) {
    console.error('Migrate hatası:', error);
    process.exit(1);
  } finally {
    client.release();
  }
};

migrate();
