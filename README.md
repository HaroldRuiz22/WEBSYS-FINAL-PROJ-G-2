# Antripolo – Accommodation Directory for Antipolo City

A web system that helps visitors find places to stay in Antipolo, Rizal. Visitors can browse, search and filter accommodations. An admin can add, edit, verify and remove listings. The listings are stored in a **MariaDB/MySQL database** and served through an **Express (Node.js) REST API**.

> Group: _<group name>_ · Section: _<section>_ · Members: _<names>_

---

## 1. Project overview

| | |
|---|---|
| **Problem** | Information about places to stay in Antipolo is scattered across social media pages and is often outdated. |
| **Intended users** | **Visitors/tourists** looking for a place to stay, and an **admin** who keeps the directory accurate. |
| **Objectives** | Give visitors one place to compare accommodations; let the admin keep listings current; show how recently each listing was verified. |
| **Scope** | Browse, search, filter and sort listings; view details, photos and a map; save favorites; admin login and listing management. |
| **Out of scope** | Online booking and payments, visitor accounts, reviews. |

### How users complete the main tasks
- **Visitor:** open the site → browse or filter listings → open a listing to see photos, amenities, location and contact link → heart it to save it as a favorite.
- **Admin:** click the admin button → log in → add, edit, verify or remove listings → changes are saved to the database and are visible to every visitor.

---

## 2. System architecture

```
┌──────────────────────────────┐        ┌───────────────────────────────┐
│ FRONTEND (browser)           │        │ EXTERNAL SERVICES             │
│ public/index.html            │───────►│ Google Fonts (DM Sans)        │
│ HTML + CSS + vanilla JS SPA  │        │ Google Maps embed (iframe,    │
│   also used for directions)   │
│ hash router, search/filter,  │        │ Facebook pages (links)        │
│ admin panel, favorites       │        └───────────────────────────────┘
└──────────────┬───────────────┘
               │  fetch()  JSON over HTTP  (/api/...)
               ▼
┌──────────────────────────────┐
│ BACKEND / API (Node.js)      │  validates input, checks admin login (JWT),
│ server.js  (Express)         │  saves uploaded photos to public/assets/uploads
└──────────────┬───────────────┘
               │  SQL (mysql2, parameterized queries)
               ▼
┌──────────────────────────────┐
│ DATABASE (MariaDB / MySQL)   │  accommodations, amenities, photos, admins
└──────────────────────────────┘
```

The browser keeps the loaded listings in memory and filters them there. Every change an admin makes goes through the API and is stored in the database.

### Technologies used
| Layer | Technology | Role |
|---|---|---|
| Frontend | HTML, CSS, JavaScript (no framework) | Single-page interface with a hash router |
| Backend | Node.js 18+, Express 4 | REST API and static file server |
| Database | MariaDB 10.3+ (tested on 10.11) or MySQL 5.7/8, `mysql2` driver | Stores listings, amenities, photos and admin accounts |
| Security | `bcryptjs`, `jsonwebtoken`, `express-rate-limit` | Password hashing, login tokens, login rate limiting |
| Config | `dotenv` | Reads secrets from `.env` |
| External | Google Fonts, Google Maps embed, Facebook | Typeface, location map and route directions, listing contact page |

---

## 3. Features

**Visitors**
- Browse all listings as cards; open a detail page for each (`#accommodation-<id>`)
- Search by name or location; filter by type, price range and amenities; sort by price or rating
- Photo gallery, amenities, check-in/out and house rules, embedded map, Facebook link
- "Needs Verification" badge on listings not verified for 180 days
- Favorites, saved per visitor in the browser
- **Theme:** Light, Dark or System (follows the device setting live). Chosen from the header menu and remembered in the browser
- **Compare:** tap the compare icon on any two listings (cards, quick view or detail page). A tray appears at the bottom; "Compare" opens a side-by-side page (price, rating, features, amenities, check-in/out, nearby, last updated) with the cheaper / higher-rated place highlighted. The URL (e.g. `#compare-1-3`) can be shared, and either place can be changed from the dropdowns
- **Directions:** on a listing's page, type where you are starting from (or tap "My location"), pick car / public transit / walking, and the map shows the route to the accommodation. "Open directions in Google Maps" hands the route to the Google Maps app

**Admin**
- Login (email + password) with a 2-hour session
- Add, edit, verify ("last updated" = today) and remove listings
- Upload up to 5 photos per listing (resized in the browser, checked again on the server)

**Input validation and error handling**
- The server rejects bad input with HTTP 400 and a readable message: missing name or address, invalid type, negative price, invalid Facebook link, more than 5 photos, files that are not real JPEG/PNG/WebP images.
- Wrong login returns 401, too many attempts returns 429, missing listing returns 404, oversized upload returns 413.
- If the API cannot be reached, the page shows a clear error banner instead of an empty site.

---

## 4. Project structure

```
antripolo/
├── server.js              Express app: API routes, validation, auth, photo handling
├── db.js                  MySQL/MariaDB connection pool
├── db/
│   ├── schema.sql         Table definitions
│   └── seed-data.json     The 12 starting listings
├── scripts/
│   ├── setup.js           Creates database + tables, seeds listings, creates first admin
│   └── create-admin.js    Adds an admin or resets a password
├── public/
│   ├── index.html         The website (frontend)
│   └── assets/            Images (uploads/ holds admin-uploaded photos)
├── .env.example           Template for your private settings
├── .gitignore             Keeps .env and node_modules out of Git
└── package.json
```

---

## 5. Setup on Windows (step by step)

### A. Install the requirements (once)
1. **Node.js (LTS)** – download from https://nodejs.org and install with the defaults. This also installs `npm`.
2. **MariaDB** – download *MariaDB Community Server → Windows (MSI Installer)* from https://mariadb.org/download and run it.
   - On the password screen, set a **root password** and write it down. Use letters and numbers only (avoid `#`, quotes and spaces).
   - Leave *Install as service* and the default port **3306** unchanged. MariaDB then starts automatically with Windows.
   - (MySQL 5.7/8 also works. XAMPP is not required.)
3. **Git** (to clone the project) – https://git-scm.com

### B. Get the project and install packages (once)
```
git clone https://github.com/YOUR-USERNAME/antripolo.git
cd antripolo
npm install
```
Tip: to open a terminal in a folder, click the File Explorer address bar, type `cmd`, and press Enter.

### C. Create your `.env` file (once)
```
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
notepad .env
```
Fill it in (no quotes, no spaces around `=`):

| Setting | Value |
|---|---|
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_USER` | `root` |
| `DB_PASS` | the MariaDB root password you set during installation (not empty) |
| `DB_NAME` | `antripolo` |
| `JWT_SECRET` | the long text printed by the `node -e` command above |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | the admin login you want (password 8+ characters, not `admin123`) |

### D. Create the database (once)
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
This creates the database and tables, loads the 12 listings, and creates your admin account with a hashed password. It is safe to run again and never overwrites existing data.

### E. Run the site (every time)
```
npm start
```
Open **http://localhost:3000**. Keep the terminal open while using the site; press `Ctrl+C` to stop. Do not open `index.html` by double-clicking it, because the page loads its data from the API.

### Other commands
| Command | What it does |
|---|---|
| `npm run setup:reset` | Drops the listing tables and reloads the original 12 (admin accounts are kept) |
| `npm run create-admin -- you@example.com "new password"` | Adds an admin or resets a password |

---

## 6. Development workflow (Git and GitHub)

- `main` is the stable branch. Nobody commits directly to it.
- Each task is done on its own branch, then merged by a **Pull Request** that another member reviews.
```
git pull                              # get the latest work first
git checkout -b feature/short-name    # one branch per task
git add .
git commit -m "Describe what changed"
git push -u origin feature/short-name
```
Then open a Pull Request on GitHub and merge it into `main` after review.

- **Never commit `.env`.** It contains passwords and is already listed in `.gitignore`. Each member creates their own `.env`.
- **Each member has their own local database.** The structure and starting listings come from `db/schema.sql` and `db/seed-data.json`, so everyone starts with the same data. Listings added on one computer do not appear on another, unless the project is deployed with a shared hosted database.
- **CI/CD:** none is implemented. A possible next step is a GitHub Actions workflow that runs `npm install` and checks the code on every Pull Request.

---

## 7. API documentation

Base URL: `http://localhost:3000`. All responses are JSON. Errors look like `{ "error": "message" }`.

| Method & endpoint | Access | Purpose |
|---|---|---|
| `GET /api/accommodations?type=&q=&min=&max=` | Public | List listings, optionally filtered by type, search text and price range |
| `GET /api/accommodations/:id` | Public | One listing |
| `POST /api/admin/login` | Public (10 attempts / 15 min) | Body `{ email, password }` → returns `{ token }` |
| `POST /api/accommodations` | Admin | Add a listing → 201 with the saved listing |
| `PUT /api/accommodations/:id` | Admin | Edit a listing |
| `POST /api/accommodations/:id/verify` | Admin | Set "last updated" to today |
| `DELETE /api/accommodations/:id` | Admin | Remove a listing → 204 |
| `GET /api/health` | Public | Checks the server and database connection |

Admin requests must send the header `Authorization: Bearer <token>`.

**Example – add a listing**
```http
POST /api/accommodations
Authorization: Bearer <token>
Content-Type: application/json

{ "name": "Sample Inn", "type": "Inn", "address": "1 Main St, Antipolo, Rizal",
  "price": 1500, "rating": 4.2, "amenities": ["WiFi", "Parking"], "photos": [] }
```

**Validation rules:** `name` is required (max 120 characters); `type` is one of Resort, Hotel, Inn, Homestay; `address` is required (max 255); `price` is a non-negative number; `rating` is 0–5; `facebook` must start with http(s)://; up to 12 amenities; up to 5 photos (JPEG, PNG or WebP, max 3 MB each).

---

## 8. Database

Four tables, defined in `db/schema.sql`:

| Table | Main columns | Notes |
|---|---|---|
| `accommodations` | id, name, type, address, price, img, description, rating, phone, facebook, info (JSON), updated | One row per listing |
| `amenities` | accommodation_id, label, sort_order | Deleted automatically with its listing |
| `photos` | accommodation_id, url, sort_order | Deleted automatically with its listing |
| `admins` | email, password_hash | Passwords are stored as bcrypt hashes only |

**How data moves:** the page calls `GET /api/accommodations` once at load. The server reads the tables and returns each listing with its amenities and photos. When the admin saves a change, the browser sends it to the API, the server validates it and writes it in a database transaction, and the browser updates its in-memory copy with the saved result.

---

## 9. Security notes
- All SQL uses parameter placeholders, so user input is never joined into a query.
- Admin passwords are hashed with bcrypt, and login tokens are signed and expire after 2 hours.
- Uploaded files are checked by their real contents, not their file name.
- `.env` is never committed. Changing `JWT_SECRET` logs every admin out.
- When deployed, serve the site over **HTTPS**, otherwise the password and token travel in clear text.

---

## 10. Deployment approach
1. Push the project to GitHub (`.gitignore` already excludes `.env` and `node_modules`).
2. Create a hosted MySQL/MariaDB database with a provider of your choice.
3. On a Node host (for example Render or Railway): build command `npm install`, start command `npm start`. Add the `.env` values as environment variables, plus `TRUST_PROXY=1`.
4. Run `npm run setup` once against the hosted database (from your computer using the hosted `DB_*` values, or from the host's shell).
5. **Uploaded photos:** many free hosts erase the disk on each redeploy. Attach a persistent disk to `public/assets/uploads`, or move uploads to cloud storage later.

---

## 11. Known limitations and proposed improvements

| Limitation | Proposed improvement |
|---|---|
| Only one kind of account (admin); visitors cannot register | Visitor accounts with saved favorites on the server |
| Favorites are stored per browser | Store favorites per account in the database |
| Uploaded photos are stored on the server's disk | Move to cloud storage (Cloudinary, S3) |
| The whole listing set is loaded at once and filtered in the browser | Server-side pagination and filtering (the API already supports filters) |
| No online booking, reviews or ratings from visitors | Add reviews and booking inquiries |
| No automated test suite or CI/CD pipeline in the repository | Add tests and a GitHub Actions workflow |
| Each developer has a separate local database | Use one shared hosted database for the team |
| Map and fonts need an internet connection | Add a fallback when external services are unavailable |

---

## 12. Troubleshooting

| Message | Fix |
|---|---|
| `'npm' is not recognized` | Node.js is not installed, or the terminal was opened before installing it. Install it and open a new terminal. |
| `ECONNREFUSED` | MariaDB is not running. Press Win+R, type `services.msc`, find **MariaDB**, right-click → Start. |
| `ER_ACCESS_DENIED_ERROR` | `DB_USER` or `DB_PASS` in `.env` is wrong. With MariaDB, `DB_PASS` must be the root password you set. |
| `JWT_SECRET is missing…` | Put a real random secret in `.env`. |
| `EADDRINUSE` | Port 3000 is in use. Add `PORT=3001` to `.env` and open `http://localhost:3001`. |
| `.env` not found or ignored | Notepad may have saved it as `.env.txt`. Run `copy .env.example .env` again, then `notepad .env`. |
| Page shows "couldn't load the listings" | Open `http://localhost:3000` (not the file), make sure `npm start` is running, and check `http://localhost:3000/api/health` shows `{"ok":true}`. |

---

## 13. Appendix

| Item | Link |
|---|---|
| Source code repository | _https://github.com/YOUR-USERNAME/antripolo_ |
| API documentation | Section 7 of this README |
| Database schema | `db/schema.sql` |
| Starting data | `db/seed-data.json` |
| System architecture diagram | Section 2 of this README (add a diagram image to the repo if required) |
| Other supporting documents | _add links here (proposal, user manual, slides)_ |


---

## Static demo on GitHub Pages (view-only)

The same `public/index.html` also runs without the backend. On GitHub Pages (or any host with no `/api`) it reads the listings from `public/data/accommodations.json`, and the **Admin** button is hidden. Browsing, search, filters, sorting, details, photos, maps, favorites and compare all work. Admin login, adding/editing listings and photo uploads do **not** (they need the Express + MySQL server).

**Publish it**
1. Push this repo to GitHub (the `.github/workflows/pages.yml` workflow is included).
2. In the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` (or run the workflow from the **Actions** tab). The site appears at `https://<your-username>.github.io/<repo-name>/`.

**Keep the demo in sync with your database**
Run `npm run export-static` (needs MySQL running and `.env` filled in), then commit and push `public/data/accommodations.json`. Photos uploaded through the admin panel live in `public/assets/uploads/`, which is git-ignored, so commit them too if you want them to show on the demo.
