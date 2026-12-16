# Antripolo – Setup Guide

Accommodation Directory for Antipolo, Rizal · Group 2 · ICS-01-304A

This guide shows how to **run** and **operate** the Antripolo web system on Windows, and how to put it online with a Cloudflare Tunnel. For the design, API, and database details, see the technical documentation in `docs/`.

**Live demo (view-only):** https://dric0zz.github.io/WEBSYS-FINAL-PROJ-G-2/

---

## 1. Install the requirements (once)

1. **Node.js (LTS)**: https://nodejs.org (install with the defaults; this also installs `npm`).
2. **MariaDB**: *MariaDB Community Server → Windows (MSI Installer)* from https://mariadb.org/download.
   - Set a **root password** and write it down (letters and numbers only).
   - Keep *Install as service* and port **3306** as they are.
   - MySQL 5.7/8 also works.
3. **Git**: https://git-scm.com

## 2. Get the project (once)

```
git clone https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2.git
cd WEBSYS-FINAL-PROJ-G-2
npm install
```

Tip: to open a terminal in a folder, click the File Explorer address bar, type `cmd`, and press Enter.

## 3. Create your `.env` file (once)

```
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
notepad .env
```

Copy the long text printed by the second command into `JWT_SECRET`. Fill in the file with no quotes and no spaces around `=`:

| Setting | Value |
|---|---|
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_USER` | `root` |
| `DB_PASS` | the MariaDB root password (not empty) |
| `DB_NAME` | `antripolo` |
| `JWT_SECRET` | the long random text (16+ characters) |
| `ADMIN_EMAIL` | your admin email |
| `ADMIN_PASSWORD` | your admin password (8+ characters, not `admin123`) |
| `PORT` | optional, default `3000` |

Do not use the `#` character in any value (for example in a password). The `.env` loader treats `#` as the start of a comment and silently cuts the value there.

Never upload `.env` to GitHub. It is already listed in `.gitignore`.

## 4. Create the database (once)

```
npm run setup
```

Expected output:

```
Database "antripolo" is ready.
Tables are ready.
Seeded 12 listings.
Admin account created for you@example.com.
```

This creates the database and tables, loads the 12 listings, and creates your admin account. It is safe to run again and never overwrites existing data.

## 5. Run the system (every time)

```
npm start
```

Open **http://localhost:3000**. Keep the terminal open while using the site. Press `Ctrl+C` to stop it.

- Check that everything works: **http://localhost:3000/api/health** should show `{"ok":true}`.
- Do not open `index.html` by double-clicking it. That only shows demo mode.
- When you come back later: make sure MariaDB is running, open a terminal in the project folder, and run `npm start`. You do not need to repeat steps 1 to 4.

---

## 6. Put the system online with Cloudflare Tunnel (optional)

The full system runs on your computer. A **Cloudflare Tunnel** lets other people open it from the internet over HTTPS, without changing router settings or opening ports. The database stays on your computer and is never exposed.

1. Do steps 1 to 5 first. The site must already work at http://localhost:3000.
2. Install `cloudflared` (once):
   ```
   winget install --id Cloudflare.cloudflared
   ```
   Close and reopen the terminal afterwards.
3. In `.env`, add `TRUST_PROXY=1`, then stop and restart `npm start`. This makes the login rate limit count each visitor's real address.
4. Leave `npm start` running. Open a **second terminal** and run:
   ```
   cloudflared tunnel --url http://localhost:3000
   ```
5. The terminal prints an address ending in `trycloudflare.com`. Open it from any device to use the full system, including the real admin login.

Good to know:
- The site is online only while your computer is on, MariaDB is running, `npm start` is running, and the tunnel terminal is open. Press `Ctrl+C` in the tunnel terminal to take the site offline.
- This quick tunnel gets a **new address every time** you start it. A permanent address needs a tunnel created in your Cloudflare account with your own domain (Cloudflare dashboard → Zero Trust → Networks → Tunnels), pointing to `http://localhost:3000`.
- Photos uploaded by the admin are saved on your computer's disk.
- Share the address only with the people who need it, and use a strong `ADMIN_PASSWORD` because the login is now reachable from the internet.

---

## 7. How to operate the system

### As a visitor (no login)

1. Go to **Accommodations**.
2. Type a location, set a minimum and maximum price, and press **Search**. Use the type chips (Resorts, Hotels, Inns, Homestays, Favorite), the amenity filters, and the sort menu. Press **Reset** to clear them.
3. Press a card to see the full details: photos, price per night, rating, address, amenities, house rules, nearby places, and map.
4. Press **Contact now** for the phone number, or open the listing's Facebook page. The system does not take bookings.
5. Press the heart to save a favorite.
6. Press the compare icon on two listings, then **Compare** in the tray at the bottom, to see them side by side.
7. For directions, type a starting point or press **My location**, choose car, public transit, or walking, and follow the route on the map.
8. Use the theme menu in the header for Light, Dark, or System.

A listing marked **Needs Verification** has not been updated for more than 180 days. Confirm the price with the owner first.

### As the administrator

1. Click **Admin** in the header and log in with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The login lasts 2 hours.
2. **Add:** press **Add listing**, fill in the form (name, type, price per night, address, contact number, rating, Facebook link, description, amenities), add up to 5 photos (JPEG, PNG, or WebP, 3 MB each), and save.
3. **Edit:** choose **Edit** on a row, change the fields, and save.
4. **Verify:** after confirming the details with the owner, press **Verify**. This sets "last updated" to today and removes the "Needs Verification" label.
5. **Remove:** press **Remove** and confirm. The listing, its amenities, and its photos are deleted.
6. **Log out** when done.

Add another admin or reset a password:

```
npm run create-admin -- other@example.com "a strong password"
```

### Demo mode (GitHub Pages)

The live demo has no server or database. All visitor features work. To try the admin panel, press **Admin** and use the demo login shown in the dialog (`admin@antripolo.demo` / `demo1234`). Demo changes are saved only in your own browser and can be undone with **Reset demo data**. For the real system, follow steps 1 to 5 (and Section 6 to put it online).

---

## 8. Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the website and API |
| `npm run setup` | Creates the database, tables, 12 listings, and first admin (safe to repeat) |
| `npm run setup:reset` | Reloads the original 12 listings (admin accounts are kept) |
| `npm run create-admin -- email "password"` | Adds an admin or resets a password |
| `npm run export-static` | Writes the listings from the database to `public/data/accommodations.json` |

---

## 9. Troubleshooting

| Message or problem | Fix |
|---|---|
| `'npm' is not recognized` | Install Node.js, then open a new terminal. |
| `ECONNREFUSED` | MariaDB is not running. Press Win+R, type `services.msc`, find **MariaDB**, right-click → Start. |
| `ER_ACCESS_DENIED_ERROR` | `DB_USER` or `DB_PASS` in `.env` is wrong. `DB_PASS` must be the MariaDB root password. |
| `JWT_SECRET is missing or still the placeholder value` | Put a real random secret (16+ characters) in `.env`. |
| `EADDRINUSE` | Port 3000 is busy. Add `PORT=3001` to `.env` and open `http://localhost:3001`. |
| Admin password is not accepted, although it matches `.env` | The password probably contains `#`, so only the part before it was used. Choose a password without `#`, then run `npm run create-admin -- email "new password"`. |
| `.env` is ignored | Notepad may have saved it as `.env.txt`. Run `copy .env.example .env` again, then `notepad .env`. |
| `No admin account created` | `ADMIN_EMAIL` or `ADMIN_PASSWORD` is missing or too weak. Fix `.env` and run `npm run setup` again, or use `npm run create-admin`. |
| Cannot log in as admin | Check the email and password in `.env`. Reset with `npm run create-admin -- email "new password"`. After 10 wrong attempts, wait about 15 minutes. |
| Red banner: listings could not be loaded | Open `http://localhost:3000` (not the file), make sure `npm start` is running, and check `/api/health`. |
| Yellow "Demo mode" note on my computer | You opened `index.html` as a file. Run `npm start` and use `http://localhost:3000`. |
| Listings are missing or wrong | Run `npm run setup:reset`. |
| Photo upload fails | Use JPEG, PNG, or WebP, up to 5 photos and 3 MB each. |
| `'cloudflared' is not recognized` | Install it with `winget install --id Cloudflare.cloudflared`, then open a new terminal. |
| Cloudflare address shows error 502 or a blank page | The server is not running. Start `npm start` first, and make sure the tunnel points to the same port (`http://localhost:3000`, or your `PORT`). |
| The Cloudflare address stopped working | A quick tunnel gets a new address each time. Restart the tunnel command and use the new address. |
| Too many login attempts, even for one person, through the tunnel | Add `TRUST_PROXY=1` to `.env` and restart `npm start`. |
| "My location" does nothing | Allow location access in the browser, or type the starting point. |

## Presentation Link
https://drive.google.com/drive/folders/1pA7ORVIWfjYKddaBXxCdMXjQNQHAvwlF?usp=sharing
