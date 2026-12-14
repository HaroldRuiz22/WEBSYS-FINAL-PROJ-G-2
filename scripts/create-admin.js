'use strict';
/* Create an admin, or reset an admin's password:
 *   npm run create-admin -- you@example.com "a strong password"            */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../db');

(async () => {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const password = process.argv[3] || '';
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    console.error('Usage: npm run create-admin -- <email> "<password, at least 8 characters>"');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    'INSERT INTO admins (email, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)',
    [email, hash]);
  console.log(`Admin saved: ${email}`);
  await pool.end();
})().catch((err) => { console.error(err.message); process.exit(1); });
