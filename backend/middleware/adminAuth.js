const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminPassword = process.env.ADMIN_PASSWORD || '1234';

const adminAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Token bulunamadı' });
  }

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    if (decoded.type === 'admin') {
      req.admin = decoded;
      next();
    } else {
      res.status(403).json({ error: 'Admin yetkisi gerekli' });
    }
  } catch (error) {
    res.status(401).json({ error: 'Geçersiz token' });
  }
};

module.exports = { adminAuth, adminUsername, adminPassword };
