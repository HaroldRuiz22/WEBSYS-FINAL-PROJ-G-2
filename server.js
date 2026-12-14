'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('./db');

/* ------------------------------------------------------------------ config */
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || '';
if (JWT_SECRET.length < 16 || JWT_SECRET.startsWith('change-me')) {
  console.error('\nJWT_SECRET is missing or still the placeholder value.');
  console.error('Set a long random string in your .env file, e.g.:');
  console.error('  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"\n');
  process.exit(1);
}

const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'assets', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const TYPES = ['Resort', 'Hotel', 'Inn', 'Homestay'];
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/* --------------------------------------------------------------- data access */
function parseInfo(v) {
  if (v == null) return null;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } }
  return v; // MySQL's JSON type is already parsed by mysql2
}

function toDto(row, amenities, photos) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    price: Number(row.price),
    img: row.img,
    description: row.description,
    rating: Number(row.rating),
    phone: row.phone,
    facebook: row.facebook,
    info: parseInfo(row.info),
    updated: row.updated,
    amenities,
    photos: photos.length ? photos : (row.img ? [row.img] : []),
  };
}

async function loadMany(db, whereSql = '', args = []) {
  const [rows] = await db.query(`SELECT * FROM accommodations ${whereSql} ORDER BY id`, args);
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [am] = await db.query(
    'SELECT accommodation_id, label FROM amenities WHERE accommodation_id IN (?) ORDER BY accommodation_id, sort_order, id', [ids]);
  const [ph] = await db.query(
    'SELECT accommodation_id, url FROM photos WHERE accommodation_id IN (?) ORDER BY accommodation_id, sort_order, id', [ids]);
  const amBy = new Map(), phBy = new Map();
  for (const a of am) (amBy.get(a.accommodation_id) || amBy.set(a.accommodation_id, []).get(a.accommodation_id)).push(a.label);
  for (const p of ph) (phBy.get(p.accommodation_id) || phBy.set(p.accommodation_id, []).get(p.accommodation_id)).push(p.url);
  return rows.map((r) => toDto(r, amBy.get(r.id) || [], phBy.get(r.id) || []));
}

async function loadOne(db, id) {
  const list = await loadMany(db, 'WHERE id = ?', [id]);
  return list[0] || null;
}

function parseId(raw) {
  const id = Number.parseInt(raw, 10);
  if (!Number.isInteger(id) || id < 1 || String(id) !== String(raw)) throw new HttpError(404, 'Listing not found.');
  return id;
}

/* ---------------------------------------------------------------- validation */
function validateListing(b) {
  if (!b || typeof b !== 'object') throw bad('Missing listing data.');
  const s = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

  const name = s(b.name);
  if (!name) throw bad("Please enter the accommodation's name.");
  if (name.length > 120) throw bad('The name is too long (max 120 characters).');

  const type = s(b.type);
  if (!TYPES.includes(type)) throw bad('Please choose a valid accommodation type.');

  const address = s(b.address);
  if (!address) throw bad('Please enter the address.');
  if (address.length > 255) throw bad('The address is too long (max 255 characters).');

  const priceN = Number(b.price);
  if (!Number.isFinite(priceN) || priceN < 0 || priceN > 10000000) throw bad('Please enter a valid price per night.');

  let rating = Number(b.rating);
  if (!Number.isFinite(rating)) rating = 4;
  rating = Math.round(Math.min(5, Math.max(0, rating)) * 10) / 10;

  const phone = s(b.phone);
  if (phone.length > 40) throw bad('The contact number is too long (max 40 characters).');

  let facebook = s(b.facebook);
  if (facebook) {
    if (facebook.length > 500 || !/^https?:\/\/\S+$/i.test(facebook)) throw bad('The Facebook link must start with http:// or https://');
  } else {
    facebook = 'https://www.facebook.com/search/top?q=' + encodeURIComponent(name + ' Antipolo');
  }

  let description = typeof b.description === 'string' ? b.description.replace(/\r\n/g, '\n').trim() : '';
  if (description.length > 10000) throw bad('The description is too long.');
  if (!description) description = `${name} is ${/^[aeiou]/i.test(type) ? 'an' : 'a'} ${type.toLowerCase()} in Antipolo, Rizal.`;

  let amenities;
  if (b.amenities !== undefined) {
    if (!Array.isArray(b.amenities)) throw bad('Amenities must be a list.');
    amenities = b.amenities.map((x) => s(x)).filter(Boolean).slice(0, 12);
    if (amenities.some((a) => a.length > 100)) throw bad('An amenity is too long (max 100 characters).');
  }

  return { name, type, address, price: Math.round(priceN), rating, phone, facebook, description, amenities };
}

/* -------------------------------------------------------------------- photos */
const KEY_RE = /^[\w.-]{1,100}\.(?:jpe?g|png|webp)$/i;                  // built-in key, e.g. altaroca-pool.jpg
const PATH_RE = /^assets\/(?:[\w.-]+\/)*[\w.-]+\.(?:jpe?g|png|webp)$/i; // site-relative path
const URL_RE = /^https?:\/\/\S{1,500}$/i;                                // external image URL
const DATA_HEAD = /^data:image\/(?:jpeg|png|webp);base64,/i;

function sniffExt(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

/** Turns the photo list from the browser into stored references. Uploaded data-URLs are saved as files. */
async function resolvePhotos(list, savedFiles) {
  if (!Array.isArray(list)) throw bad('Photos must be a list.');
  if (list.length > MAX_PHOTOS) throw bad(`You can add up to ${MAX_PHOTOS} photos.`);
  const out = [];
  for (const p of list) {
    if (typeof p !== 'string') throw bad('Invalid photo.');
    const head = DATA_HEAD.exec(p);
    if (head) {
      const b64 = p.slice(head[0].length);
      if (b64.length > MAX_PHOTO_BYTES * 1.4) throw bad('A photo is too large (max 3 MB each).');
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw bad('Invalid photo data.');
      const buf = Buffer.from(b64, 'base64');
      if (buf.length > MAX_PHOTO_BYTES) throw bad('A photo is too large (max 3 MB each).');
      const ext = sniffExt(buf); // trust the file's bytes, not the claimed type
      if (!ext) throw bad('Photos must be JPEG, PNG or WebP images.');
      const name = crypto.randomBytes(12).toString('hex') + '.' + ext;
      await fs.promises.writeFile(path.join(UPLOAD_DIR, name), buf);
      savedFiles.push(name);
      out.push('assets/uploads/' + name);
    } else if (KEY_RE.test(p) || (PATH_RE.test(p) && !p.includes('..')) || URL_RE.test(p)) {
      out.push(p);
    } else {
      throw bad('Invalid photo reference.');
    }
  }
  return out;
}

async function removeUploads(urls) {
  await Promise.all(urls
    .filter((u) => typeof u === 'string' && u.startsWith('assets/uploads/'))
    .map((u) => fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(u))).catch(() => {})));
}

/* ------------------------------------------------------------- write listing */
async function saveListing(id, body) {
  const d = validateListing(body);
  const savedFiles = [];
  let conn;
  try {
    const photos = body.photos === undefined && id != null ? null : await resolvePhotos(body.photos === undefined ? [] : body.photos, savedFiles);
    conn = await pool.getConnection();
    await conn.beginTransaction();

    let oldPhotos = [];
    if (id == null) {
      const [r] = await conn.query(
        `INSERT INTO accommodations (name, type, address, price, img, description, rating, phone, facebook, updated)
         VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, CURDATE())`,
        [d.name, d.type, d.address, d.price, d.description, d.rating, d.phone, d.facebook]);
      id = r.insertId;
    } else {
      const [found] = await conn.query('SELECT id FROM accommodations WHERE id = ? FOR UPDATE', [id]);
      if (!found.length) throw new HttpError(404, 'Listing not found.');
      const [old] = await conn.query('SELECT url FROM photos WHERE accommodation_id = ?', [id]);
      oldPhotos = old.map((o) => o.url);
      await conn.query(
        `UPDATE accommodations SET name = ?, type = ?, address = ?, price = ?, description = ?,
           rating = ?, phone = ?, facebook = ?, updated = CURDATE() WHERE id = ?`,
        [d.name, d.type, d.address, d.price, d.description, d.rating, d.phone, d.facebook, id]);
    }

    if (d.amenities !== undefined) {
      await conn.query('DELETE FROM amenities WHERE accommodation_id = ?', [id]);
      if (d.amenities.length) {
        await conn.query('INSERT INTO amenities (accommodation_id, label, sort_order) VALUES ?',
          [d.amenities.map((label, i) => [id, label, i])]);
      }
    }
    if (photos !== null) {
      await conn.query('DELETE FROM photos WHERE accommodation_id = ?', [id]);
      if (photos.length) {
        await conn.query('INSERT INTO photos (accommodation_id, url, sort_order) VALUES ?',
          [photos.map((url, i) => [id, url, i])]);
      }
    }
    await conn.commit();
    if (photos !== null) await removeUploads(oldPhotos.filter((u) => !photos.includes(u)));
    return id;
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    await removeUploads(savedFiles.map((n) => 'assets/uploads/' + n));
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

/* ----------------------------------------------------------------- the app */
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '15mb' })); // photos are sent as base64 data-URLs

/* ---- auth */
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10); // keeps timing similar for unknown emails
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait a few minutes and try again.' },
});

function requireAdmin(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return next(new HttpError(401, 'Please log in.'));
  try {
    req.admin = jwt.verify(m[1], JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired. Please log in again.'));
  }
}

app.post('/api/admin/login', loginLimiter, wrap(async (req, res) => {
  const email = String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 120);
  const password = String((req.body && req.body.password) || '').slice(0, 200);
  const [rows] = await pool.query('SELECT id, email, password_hash FROM admins WHERE email = ?', [email]);
  const admin = rows[0];
  const ok = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, 'Incorrect email or password.');
  const token = jwt.sign({ sub: admin.id, email: admin.email }, JWT_SECRET, { algorithm: 'HS256', expiresIn: '2h' });
  res.json({ token, email: admin.email });
}));

/* ---- public API */
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

app.get('/api/health', wrap(async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true });
}));

app.get('/api/accommodations', wrap(async (req, res) => {
  const where = [], args = [];
  const { type, q, min, max } = req.query;
  if (type !== undefined && type !== '') {
    if (typeof type !== 'string' || !TYPES.includes(type)) throw bad('Unknown accommodation type.');
    where.push('type = ?'); args.push(type);
  }
  if (typeof q === 'string' && q.trim()) {
    const like = '%' + q.trim().slice(0, 100).replace(/[\\%_]/g, '\\$&') + '%';
    where.push('(name LIKE ? OR address LIKE ?)'); args.push(like, like);
  }
  for (const [val, op] of [[min, '>='], [max, '<=']]) {
    if (val !== undefined && val !== '') {
      const n = Number(val);
      if (!Number.isFinite(n)) throw bad('Price filters must be numbers.');
      where.push(`price ${op} ?`); args.push(n);
    }
  }
  res.json(await loadMany(pool, where.length ? 'WHERE ' + where.join(' AND ') : '', args));
}));

app.get('/api/accommodations/:id', wrap(async (req, res) => {
  const item = await loadOne(pool, parseId(req.params.id));
  if (!item) throw new HttpError(404, 'Listing not found.');
  res.json(item);
}));

/* ---- admin API */
app.post('/api/accommodations', requireAdmin, wrap(async (req, res) => {
  const id = await saveListing(null, req.body);
  res.status(201).json(await loadOne(pool, id));
}));

app.put('/api/accommodations/:id', requireAdmin, wrap(async (req, res) => {
  const id = await saveListing(parseId(req.params.id), req.body);
  res.json(await loadOne(pool, id));
}));

app.post('/api/accommodations/:id/verify', requireAdmin, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const [r] = await pool.query('UPDATE accommodations SET updated = CURDATE() WHERE id = ?', [id]);
  if (!r.affectedRows) throw new HttpError(404, 'Listing not found.');
  res.json(await loadOne(pool, id));
}));

app.delete('/api/accommodations/:id', requireAdmin, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const [photos] = await pool.query('SELECT url FROM photos WHERE accommodation_id = ?', [id]);
  const [r] = await pool.query('DELETE FROM accommodations WHERE id = ?', [id]); // amenities/photos cascade
  if (!r.affectedRows) throw new HttpError(404, 'Listing not found.');
  await removeUploads(photos.map((p) => p.url));
  res.status(204).end();
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

/* ---- website (static files) */
app.use(express.static(PUBLIC_DIR));

/* ---- errors */
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large. Try fewer or smaller photos.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Server error. Please try again.' });
});

/* ------------------------------------------------------------------- start */
pool.query('SELECT 1').then(() => {
  app.listen(PORT, () => console.log(`Antripolo is running at http://localhost:${PORT}`));
}).catch((err) => {
  console.error('\nCould not connect to MySQL: ' + err.message);
  console.error('Check that MySQL is running and that DB_HOST, DB_USER, DB_PASS and DB_NAME in .env are correct.');
  console.error('If you have not created the database yet, run:  npm run setup\n');
  process.exit(1);
});
