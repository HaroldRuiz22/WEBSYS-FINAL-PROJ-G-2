'use strict';
/* One-time setup:  npm run setup        (safe to re-run; it never overwrites existing data)
 *                  npm run setup:reset  (drops the listing tables and re-seeds the original 12) */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const reset = process.argv.includes('--reset');
const BAD_PASSWORDS = ['admin123', 'password', 'choose-a-strong-password'];

(async () => {
  const DB_NAME = process.env.DB_NAME || 'antripolo';
  if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) throw new Error('DB_NAME may only contain letters, numbers and underscores.');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    multipleStatements: true,
    charset: 'UTF8MB4_UNICODE_CI',
    dateStrings: true,
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${DB_NAME}\``);
  console.log(`Database "${DB_NAME}" is ready.`);

  if (reset) {
    await conn.query('DROP TABLE IF EXISTS photos, amenities, accommodations');
    console.log('Dropped listing tables (admin accounts were kept).');
  }
  await conn.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  console.log('Tables are ready.');

  /* ---- seed the original 12 listings (only into an empty table) */
  const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM accommodations');
  if (n === 0) {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'db', 'seed-data.json'), 'utf8'));
    for (const a of data) {
      await conn.query(
        `INSERT INTO accommodations (id, name, type, address, price, img, description, rating, phone, facebook, info, updated)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.id, a.name, a.type, a.address, a.price, a.img || '', a.description, a.rating, a.phone || '',
         a.facebook || '', a.info ? JSON.stringify(a.info) : null, a.updated]);
      if (a.amenities.length) {
        await conn.query('INSERT INTO amenities (accommodation_id, label, sort_order) VALUES ?',
          [a.amenities.map((label, i) => [a.id, label, i])]);
      }
      if (a.photos.length) {
        await conn.query('INSERT INTO photos (accommodation_id, url, sort_order) VALUES ?',
          [a.photos.map((url, i) => [a.id, url, i])]);
      }
    }
    console.log(`Seeded ${data.length} listings.`);
  } else {
    console.log(`Listings table already has ${n} rows, so nothing was seeded.`);
  }

  /* ---- first admin account */
  const [[{ admins }]] = await conn.query('SELECT COUNT(*) AS admins FROM admins');
  if (admins === 0) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    if (!email || password.length < 8 || BAD_PASSWORDS.includes(password)) {
      console.log('\nNo admin account created. Set ADMIN_EMAIL and a strong ADMIN_PASSWORD (8+ characters)');
      console.log('in .env and run "npm run setup" again, or run:  npm run create-admin -- you@example.com "your password"');
    } else {
      await conn.query('INSERT INTO admins (email, password_hash) VALUES (?, ?)', [email, await bcrypt.hash(password, 12)]);
      console.log(`Admin account created for ${email}.`);
    }
  } else {
    console.log(`Admin accounts already exist (${admins}).`);
  }

  await conn.end();
  console.log('\nAll done. Start the site with:  npm start');
})().catch((err) => {
  console.error('\nSetup failed: ' + err.message);
  if (err.code === 'ECONNREFUSED') console.error('MySQL is not running (or DB_HOST/DB_PORT in .env is wrong).');
  if (err.code === 'ER_ACCESS_DENIED_ERROR') console.error('Wrong DB_USER or DB_PASS in .env.');
  process.exit(1);
});
