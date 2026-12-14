'use strict';
/* Writes the current listings from MySQL to public/data/accommodations.json,
 * which is what the GitHub Pages demo reads.   Usage:  npm run export-static
 * Run it whenever you change listings in the admin panel and want the demo to match, then commit and push. */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../db');

const parseInfo = (v) => {
  if (v == null) return null;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } }
  return v;
};

(async () => {
  const [rows] = await pool.query('SELECT * FROM accommodations ORDER BY id');
  const [am] = await pool.query('SELECT accommodation_id, label FROM amenities ORDER BY accommodation_id, sort_order, id');
  const [ph] = await pool.query('SELECT accommodation_id, url FROM photos ORDER BY accommodation_id, sort_order, id');
  const group = (list, key, val) => {
    const m = new Map();
    for (const r of list) { if (!m.has(r[key])) m.set(r[key], []); m.get(r[key]).push(r[val]); }
    return m;
  };
  const amBy = group(am, 'accommodation_id', 'label');
  const phBy = group(ph, 'accommodation_id', 'url');

  const out = rows.map((r) => {
    const photos = phBy.get(r.id) || [];
    return {
      id: r.id, name: r.name, type: r.type, address: r.address, price: Number(r.price), img: r.img,
      description: r.description, rating: Number(r.rating), phone: r.phone, facebook: r.facebook,
      info: parseInfo(r.info), updated: r.updated instanceof Date ? r.updated.toISOString().slice(0, 10) : r.updated,
      amenities: amBy.get(r.id) || [],
      photos: photos.length ? photos : (r.img ? [r.img] : []),
    };
  });

  const file = path.join(__dirname, '..', 'public', 'data', 'accommodations.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log(`Wrote ${out.length} listings to public/data/accommodations.json`);

  const uploaded = out.flatMap((a) => a.photos.filter((u) => u.startsWith('assets/uploads/')).map((u) => `${a.name}: ${u}`));
  if (uploaded.length) {
    console.log('\nHeads up: these photos were uploaded through the admin panel. public/assets/uploads/ is git-ignored,');
    console.log('so they will show as broken images on GitHub Pages unless you commit them (remove the uploads line in .gitignore):');
    uploaded.forEach((u) => console.log('  - ' + u));
  }
  await pool.end();
})().catch((err) => { console.error('Export failed: ' + err.message); process.exit(1); });
