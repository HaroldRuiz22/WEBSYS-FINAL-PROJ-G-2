# Antripolo: Technical Documentation

**Accommodation Directory for Antipolo, Rizal**
Group 2 · ICS-01-304A · Institute of Computer Studies · Rizal Technological University, M. Eusebio Avenue, Maybunga, Pasig City, Metro Manila
Subject: ITE212 · Instructor: Rodelio Arenas

**Team:** Balong, Katheirene Claire R. · Cabrito, Nathaniel C. · De Vega, Pauline Jean M. · Lovedorial, Sean Allen G. · Roxas, Gzhean Aldric B. · Ruiz, Harold B. · Silverio, Gem Loren R.

**Repository:** https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2

## Contents

1. Project Overview, Objectives, and Scope
2. System Architecture: Frontend, Backend/API, Database, and External Services
3. Feature Walkthrough
4. API and Database Integration Details
5. Technical Implementation, Development Workflow, and Deployment Details
6. Known Limitations and Proposed Improvements
7. Appendix: Source Code, API Documentation, and Supporting Documents

## 1. Project Overview, Objectives, and Scope

### 1.1 Overview

Antripolo is a web application that helps visitors find places to stay in Antipolo, Rizal. Tourists, pilgrims, and families on a short getaway used to look for resorts, inns, and homestays on their own. The listings were spread across social media pages, travel websites, and word of mouth, so visitors had to compare prices and locations by hand. A family could find one resort with no price, another with an old rate, and a homestay whose only contact was a personal account. In our proposal we assumed that many listed prices were outdated, that some small homestays had no online presence at all, and that visitors often gave up comparing and chose the first option they found. Antripolo puts the listings in one directory where they can be browsed, searched, filtered, sorted, and compared.

The system has two roles that use it directly. **Visitors** do not need an account. They can browse the directory, search and filter the listings, open the details of each place, save favorites, compare two places, and see directions. An **administrator** logs in to a restricted panel where listings are added, edited, verified, and removed. Resort, inn, and homestay owners do not use the system themselves. They give their details to the administrator. The system does not take bookings, so visitors contact the owner directly.

We built the system in stages. The first version was a front end only, with the listings written inside the page and admin changes kept in one browser. The second version added a backend API (Node.js and Express), a MariaDB/MySQL database, and a secure admin login, so that all visitors see the same data. Later updates added the light/dark/system theme, the compare feature, and directions. The last stage added a **static demo mode** so the project can be shown on GitHub Pages, where there is no server or database.

### 1.2 Objectives

The three objectives from the project proposal:

1. Provide one place where visitors can browse accommodations in Antipolo.
2. Let visitors narrow their options by price and location instead of searching many separate pages.
3. Keep listing information current through a single administrator.

Objectives added in later updates:

4. Let visitors compare two accommodations side by side and see directions to a place.
5. Store the listings in a database and serve them through an API, so that every visitor sees the same data.
6. Provide a view-only demo on GitHub Pages so the project can be opened without running a server.

The expected improvement is faster comparison of options and fewer outdated or missing details, because all listings are kept in one place.

### 1.3 Scope

The proposal defined four core functions. Visitors use the first three, and the administrator uses the last.

- **Browse Accommodations**
- **Search and Filter Listings**
- **View Accommodation Details**
- **Manage Listings** (administrator)

The main information kept for each listing is its name, type, location, price, contact number, photos, and the date it was last updated.

Two operating rules apply. First, only the administrator can add, edit, or remove listings, and every change needs a valid login. Second, a listing that has not been updated for more than 180 days is flagged **"Needs Verification"** so visitors know its details may be outdated. There is no public sign-up. Admin accounts are created with a setup command.

**Out of scope** (as in the proposal): online booking and payment, user reviews and ratings, and GPS navigation.

**Note on scope.** The final system goes beyond the proposal in a few places:

- Visitors can also filter by type and amenities, sort the results, mark favorites, open a quick view of a listing, **compare two places**, and switch between light, dark, and system themes.
- The proposal listed GPS navigation as out of scope and said no external system exchanges information with the system. The final version shows a route on a **Google Maps embed** and has a "My location" button that uses the browser's own location feature. This is not our own navigation system. The listing data is not shared with Google. The site also loads fonts from Google Fonts and links to each place's Facebook page.
- The proposal named three types (resort, inn, homestay). We added **Hotel**.
- The proposal mentioned a price range. The system stores one **price per night** for each listing.
- A **Verify** button lets the administrator refresh a listing's date without changing anything else.

## 2. System Architecture: Frontend, Backend/API, Database, and External Services

Antripolo uses a three-tier setup: a browser-based frontend, an Express backend that serves a REST API, and a MariaDB/MySQL database. The frontend also uses a few external services for fonts, maps, and links.

```
+--------------------+     HTTP / JSON      +----------------------+      SQL (mysql2)      +-------------------+
|  FRONTEND          |  /api/*              |  BACKEND / API       |   connection pool      |  DATABASE         |
|  HTML + CSS +      | -------------------> |  Node.js + Express   | ---------------------> |  MariaDB / MySQL  |
|  vanilla JS (SPA)  | <------------------- |  JWT login, bcrypt   | <--------------------- |  4 tables         |
|  hash router       |   JSON responses     |  input validation    |      result rows       |                   |
+---------+----------+  Authorization:      +----------+-----------+                        +-------------------+
          |             Bearer <token>                 |
          |                                            v
          v                                 public/assets/uploads/  (photos added by the admin)
+-------------------------------------+
| EXTERNAL SERVICES                   |
| Google Fonts (DM Sans typeface)     |
| Google Maps embed (map + route)     |
| Facebook pages (contact links)      |
| Browser Geolocation ("My location") |
+-------------------------------------+
```

**Demo mode (GitHub Pages).** The same `index.html` can also run with no backend and no database:

```
Repository (main) --push--> GitHub Actions (pages.yml) --publishes public/--> GitHub Pages
                                                                                   |
Visitor's browser <-- index.html (12 listings built in, demo admin saved in this browser) --+
```

| Layer | Technology | What it does |
| --- | --- | --- |
| Frontend | HTML, CSS, JavaScript (no framework), one `index.html` | Pages, search and filters, compare, directions, theme menu, admin panel, calling the API |
| Backend | Node.js 18+, Express 4, jsonwebtoken, bcryptjs, express-rate-limit, dotenv | REST API, admin login, validation, photo upload, serving the website files |
| Database | MariaDB 10.3+ (tested on 10.11) or MySQL 5.7/8, through `mysql2` | Stores listings, amenities, photos, and admin accounts |
| Storage | Local folder `public/assets/uploads/` | Photos uploaded by the administrator |
| External services | Google Fonts, Google Maps embed, Facebook links, browser Geolocation | Typeface, location map and route, listing contact page, "My location" button |
| Hosting (demo) | GitHub Pages, deployed by GitHub Actions | View-only online demo of the frontend |
| Tools | Git, GitHub, npm | Version control, packages and scripts |

**How data moves.** When a visitor opens the site, the browser asks the API for all listings once (`GET /api/accommodations`). The server reads the database and returns each listing with its amenities and photos as JSON. The browser keeps this list in memory and does the searching, filtering, sorting, and comparing there. When the administrator changes something, the browser sends the change to the API, the server checks it and saves it to the database, and the page updates with the saved result.

**Pages.** The site is a single page. A hash router shows one view at a time: `#home`, `#accommodations`, `#accommodation-<id>` (details), `#compare-<id>-<id>`, and `#about`. The Express server also serves the website files, so the frontend and the API share the same address and no extra CORS setup is needed.

**External services.** Maps and directions use Google Maps embeds (`maps.google.com/maps?...&output=embed`), which do not need an API key. Each listing links to its Facebook page for contact. The "My location" button uses the browser's own Geolocation feature, and only after the visitor allows it.

## 3. Feature Walkthrough

### 3.1 Visitor Features

**Home page.** Introduces the directory with a hero slideshow, a "Featured stays" section, "Browse by type" shortcuts (Resorts, Hotels, Inns, Homestays), and a tips card for visitors going to Antipolo during the pilgrimage season.

**Accommodations page.** Shows all listings as cards. The visitor can:

- type a **location** (for example "Taktak" or "San Roque") and set a **minimum and maximum price**, then press Search;
- pick a **type** with the chips: All, Resorts, Hotels, Inns, Homestays, or Favorite;
- turn on **amenity** filters: Pool, Pets allowed, Parking, Wi-Fi;
- **sort** by Recommended, Price (low to high or high to low), Rating (highest or lowest first), or Name (A–Z);
- press **Reset** to clear everything.

While the list loads, skeleton placeholders are shown. If nothing matches, the page says "No accommodations match your search. Try a different location or price range."

**Quick view.** A card can open a small window with the main photo, address, starting price, star rating, a few amenities, and a short description, without leaving the list. It has buttons for "View full details" and for the accommodation's Facebook page.

**Accommodation details page.** Clicking a card opens the full page with the photo gallery (with a full-screen viewer), the price per night, rating, address, and the "last updated" date. It has these sections: *About this place*, *Best for*, *Good to know* (check-in, check-out, and house rules), *Nearby*, *Amenities*, *Location* (map), and *You may also like*. A **Contact now** button shows and copies the accommodation's phone number, and its Facebook page can be opened from the page. If a listing has no phone number yet, the page says the accommodation can be reached through Facebook.

**Directions.** On the details page, the visitor types where they are starting from, or presses "My location", then chooses car, public transit, or walking. The map shows the route to the accommodation, and "Open directions in Google Maps" opens the route in the Google Maps app. The last starting point is remembered in the browser.

**Compare.** Tapping the compare icon on any two listings (cards, quick view, or details page) fills a tray at the bottom of the screen. Pressing "Compare" opens a side-by-side page with price, rating, features, amenities, check-in and check-out, nearby places, and last updated, with the cheaper and higher-rated place highlighted. The address (for example `#compare-1-3`) can be shared, and either place can be changed from the dropdowns.

**Favorites.** The heart icon saves a listing as a favorite. The "Favorite" chip on the listing page shows only the saved ones. Favorites are kept in the browser, so no login is needed.

**Needs Verification label.** Each listing shows when it was last updated. A listing not verified for more than 180 days gets a "Needs Verification" label.

**Theme.** A menu in the header lets the visitor choose Light, Dark, or System (which follows the device setting and changes live). The choice is remembered in the browser.

**About page.** Explains what the directory does, how information is kept trustworthy, who it is for, how owners can send their listing, and who made the project.

**Accessibility and layout.** The site works on phones and computers. It has a skip-to-content link, labels for screen readers, keyboard-friendly menus and dialogs, and it respects the "reduce motion" setting.

**Demo mode.** On GitHub Pages (or when `index.html` is opened as a file), the page shows a yellow "Demo mode" note. All visitor features work. The listings come from a copy built into the page.

### 3.2 Administrator Features

The admin panel opens from the **Admin** button in the header and is only usable after a successful login.

- **Login:** the administrator enters an email and password. If they are wrong, an error message is shown. After too many wrong attempts, the login is locked for a few minutes. A successful login lasts 2 hours.
- **Summary and list:** the panel shows summary numbers (such as how many listings there are and how many need verification) and a searchable table with the columns Accommodation, Type, Area, Price range, Last updated, Status, and Actions.
- **Add a listing:** a form with Name, Type, Price per night, Address, Contact number, Rating (0–5), Facebook page link, Description, Amenities, and photos.
- **Photos:** up to 5 photos per listing. The browser shrinks each photo before sending it, and the server checks that the file is really a JPEG, PNG, or WebP image (max 3 MB each).
- **Edit a listing:** the same form, filled with the current values.
- **Verify:** sets the "last updated" date to today, which removes the "Needs Verification" label.
- **Remove:** asks for confirmation first, then deletes the listing together with its amenities and photos.
- **Feedback:** every action shows a short message ("Listing added", "was removed", and so on), and errors from the server are shown in the same way.
- **Logout:** ends the session. If the login token expires while the panel is open, the panel closes and asks the administrator to log in again.

**Admin in demo mode.** With no server, the panel runs inside the browser so the whole flow can be shown. The login dialog displays the demo login (`admin@antripolo.demo` / `demo1234`). Changes are saved only in that browser (in `localStorage`), are not shared with other visitors, and can be undone with **Reset demo data**.

### 3.3 Sample Scenarios

**Scenario 1: searching and filtering (the proposal's core function).**

1. A visitor planning a weekend trip opens the website and wants an affordable homestay in a particular area of Antipolo.
2. On the Accommodations page, the visitor chooses the Homestays chip, types the area in the Location box, and sets a price range.
3. The page shows the matching listings, and the visitor opens one to see its photos, price, and contact number.
4. The visitor contacts the owner directly, having compared the options in one place.

**Exception:** if no listing matches, the page shows "No accommodations match your search. Try a different location or price range."

**Scenario 2: the administrator verifies a listing.**

1. The administrator logs in. The frontend sends `POST /api/admin/login`, and the server returns a signed token.
2. The panel shows a listing marked "Needs Verification".
3. The administrator checks the information with the owner and clicks **Verify**.
4. The frontend sends `POST /api/accommodations/:id/verify` with the header `Authorization: Bearer <token>`.
5. The server checks the token, sets `updated` to today's date, and returns the saved listing.
6. The table and the public pages update, and the label disappears.

**Exception:** if the token has expired, the server answers 401. The panel closes, the saved token is removed, and a message asks the administrator to log in again.

**Scenario 3: a visitor compares two places and gets directions.**

1. The visitor filters the list by Resorts and a maximum price.
2. The visitor taps the compare icon on two cards, and then presses "Compare" in the tray.
3. The compare page shows the two places side by side. The visitor opens the cheaper one.
4. On its details page, the visitor presses "My location", picks "Car", and the route appears on the map.

**Exception:** if the browser does not allow location access, a message asks the visitor to type the starting point instead.

### 3.4 Input Validation and Error Handling

| Situation | What happens |
| --- | --- |
| Admin leaves the name or address empty, or uses a type that does not exist | The server answers 400 with a readable message, and the form shows it |
| Price is negative or not a number | 400, "Please enter a valid price per night." |
| Facebook link does not start with `http://` or `https://` | 400, link is rejected |
| More than 5 photos, or a file that is not a real JPEG, PNG, or WebP image | 400, nothing is saved, and no partly uploaded files are left behind |
| Request or photos too large | 413, "Try fewer or smaller photos." |
| Wrong email or password | 401, "Incorrect email or password." |
| Too many login attempts | 429, "Too many login attempts. Please wait a few minutes." |
| Token missing, fake, or expired | 401, and the admin panel logs out |
| Listing does not exist | 404 |
| The website cannot reach the server | A red banner at the top of the page explains that the backend must be running |
| No listing matches the filters | "No accommodations match your search. Try a different location or price range." |

## 4. API and Database Integration Details

### 4.1 How the Frontend Talks to the API

The frontend has one helper object, `API`, with a function `API.call(method, path, body)` that wraps `fetch`. It sends JSON, adds the `Authorization: Bearer <token>` header when the administrator is logged in, and throws an error with the server's message when the response is not OK. The rest of the page does not call `fetch` for data by itself.

At start-up, `loadAccommodations()` calls `GET /api/accommodations` and stores the result in an in-memory list. The first screen is only drawn after the data has arrived (or has failed, in which case the error banner is shown). The visitor features (search, filters, sorting, compare, quick view) work on this list. The admin actions go through the API first, and the list is updated with the record the server sends back, so what the screen shows always matches the database.

**Demo mode.** The page switches to demo mode when the address ends in `github.io`, when the page is opened as a file, or when the server it came from has no `/api` (answers 404 or 405). In that case `API.call` sends the request to a small stand-in object, `DemoAPI`, instead of the network. `DemoAPI` checks the demo login, applies the same basic validation rules, and keeps the listings in the browser's `localStorage`. On a normal server the real API is always used.

The login token is kept in `sessionStorage`, so it disappears when the browser tab is closed. Favorites, the compare list, the directions starting point, and the theme choice are kept in `localStorage`, because they belong to the visitor's browser and are not stored on the server.

### 4.2 API Endpoints

The full list of routes in `server.js`. All requests and responses use JSON, and errors look like `{ "error": "message" }`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check if the API and the database are running |
| GET | `/api/accommodations` | Public | List all listings (optional filters: `type`, `q`, `min`, `max`) |
| GET | `/api/accommodations/:id` | Public | Get one listing |
| POST | `/api/admin/login` | Public (rate limited) | Log in with email and password, returns a token |
| POST | `/api/accommodations` | Admin | Add a listing (returns 201) |
| PUT | `/api/accommodations/:id` | Admin | Edit a listing |
| POST | `/api/accommodations/:id/verify` | Admin | Set "last updated" to today |
| DELETE | `/api/accommodations/:id` | Admin | Delete a listing with its amenities and photos (returns 204) |

Protected routes use a middleware function, `requireAdmin`, which reads the `Authorization: Bearer` header and answers 401 when the token is missing, wrong, or expired. Login attempts are limited to 10 per 15 minutes for each visitor address.

**Filters on the list.** `type` (Resort, Hotel, Inn, or Homestay), `q` (searches the name and address), `min` and `max` (price). The current website loads everything once and filters in the browser, but the API already supports these filters.

**Sample response** (`GET /api/accommodations/1`, shortened):

```json
{
  "id": 1,
  "name": "Altaroca Mountain Resort",
  "type": "Resort",
  "price": 3300,
  "address": "Bankers Village III, 15 Purok Sampaguita Brgy, Taktak Rd, Antipolo, Rizal",
  "img": "altaroca.jpg",
  "description": "Altaroca Mountain Resort sits in the breezy hills of Antipolo ...",
  "amenities": ["Free Wi-Fi", "Free parking", "3 outdoor pools", "Children's pool"],
  "rating": 4.5,
  "phone": "+63 917 704 2636",
  "facebook": "https://www.facebook.com/AltarocaResortAntipolo",
  "updated": "2026-11-15",
  "photos": ["altaroca-pool.jpg", "altaroca-room.jpg", "altaroca-bath.jpg"],
  "info": {
    "ci": "2:00 PM", "co": "around noon",
    "rules": ["Free parking on site"],
    "near": ["Robinsons Place Antipolo (walking distance)", "Hinulugang Taktak"],
    "best": ["Families", "Events"]
  }
}
```

**Sample requests:**

```http
POST /api/admin/login
{ "email": "admin@example.com", "password": "********" }
→ 200 { "token": "<signed token>", "email": "admin@example.com" }

POST /api/accommodations
Authorization: Bearer <token>
{ "name": "Sample Inn", "type": "Inn", "address": "1 Main St, Antipolo, Rizal",
  "price": 1500, "rating": 4.2, "amenities": ["WiFi", "Parking"], "photos": [] }
→ 201 { ...the saved listing, with its new id and today's date... }
```

**Rules the server checks on every add or edit:**

| Field | Rule |
| --- | --- |
| `name`, `address` | Required; up to 120 and 255 characters |
| `type` | One of Resort, Hotel, Inn, Homestay |
| `price` | A number from 0 up, saved as a whole peso amount |
| `rating` | 0 to 5, rounded to one decimal; values outside the range are limited to 0–5, and a value that is not a number becomes 4 |
| `phone` | Up to 40 characters |
| `facebook` | Must start with `http://` or `https://`; if empty, a Facebook search link is created |
| `description` | Up to 10,000 characters; if empty, a short default sentence is created |
| `amenities` | A list of up to 12 items, each up to 100 characters; blank items are dropped |
| `photos` | Up to 5. Each is an image key, an `assets/...` path, an `https` link, or an uploaded image (JPEG, PNG, or WebP, max 3 MB) that the server saves as a file |

### 4.3 Database Design

The database is named `antripolo`. It has four tables, defined in `db/schema.sql`.

| Table | Main columns | Notes |
| --- | --- | --- |
| `accommodations` | id, name, type, address, price, img, description, rating, phone, facebook, info, updated, created\_at | `type` is `Resort`, `Hotel`, `Inn`, or `Homestay`; `price` is a whole number of pesos; `rating` is `DECIMAL(2,1)`; `updated` is a date used for the "Needs Verification" rule; indexes on `type` and `price` |
| `amenities` | id, accommodation\_id, label, sort\_order | One row per amenity, kept in order |
| `photos` | id, accommodation\_id, url, sort\_order | One row per photo; the first photo is the main one |
| `admins` | id, email, password\_hash, created\_at | `email` is unique; only the bcrypt hash of the password is stored |

The `info` column of `accommodations` is a JSON field for the extra details shown on the details page: `ci` (check-in), `co` (check-out), `rules`, `near` (nearby places), and `best` (best for).

**Relationships:**

```
accommodations 1 ───< amenities     (one listing has many amenities)
accommodations 1 ───< photos        (one listing has many photos)
admins                              (stand-alone; used only for login)
```

- `amenities` and `photos` have a foreign key to `accommodations` with `ON DELETE CASCADE`, so deleting a listing also deletes its amenities and photos. After the delete, the server also removes the listing's uploaded photo files from the disk.
- The starting data is 12 listings (5 resorts, 3 hotels, 3 inns, and 1 homestay, with prices from ₱1,400 to ₱4,231) with 48 amenities and 60 photos. It is stored in `db/seed-data.json`.

### 4.4 Database Connection

The backend connects through a `mysql2` connection pool (`db.js`) with a limit of 10 connections. The connection settings (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`) are read from the `.env` file. All queries use placeholders (`?`), so values typed by users are never joined into the SQL text, which protects against SQL injection. The search text for `q` also has its `%` and `_` characters escaped.

Adding or editing a listing uses a **transaction**: the listing row, its amenities, and its photos are saved together, or nothing is saved. If any step fails, the changes are rolled back and any image files saved during that request are removed.

`npm run setup` (`scripts/setup.js`) creates the database and tables, loads the 12 starting listings (only when the table is empty), and creates the first admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. It is safe to run again, because it does not overwrite existing data.

## 5. Technical Implementation, Development Workflow, and Deployment Details

### 5.1 Project Structure

```
WEBSYS-FINAL-PROJ-G-2/
├── server.js                  Express app: API routes, validation, login, photo handling
├── db.js                      Database connection pool
├── db/
│   ├── schema.sql             Table definitions
│   └── seed-data.json         The 12 starting listings
├── scripts/
│   ├── setup.js               Creates database + tables, loads listings, creates first admin
│   ├── create-admin.js        Adds an admin or resets a password
│   └── export-static.js       Writes the listings from the database to public/data/accommodations.json
├── public/
│   ├── index.html             The website (HTML, CSS, JavaScript, and the demo-mode code)
│   ├── .nojekyll              Tells GitHub Pages to serve the files as they are
│   ├── data/accommodations.json   Listings exported from the database
│   └── assets/                Images (uploads/ holds photos added by the admin)
├── .github/workflows/pages.yml    GitHub Actions: publishes the demo to GitHub Pages
├── .env.example               Sample environment settings
├── .gitignore                 Keeps .env, node_modules, and uploads out of Git
├── package.json
└── README.md
```

### 5.2 Security Implementation

- Admin passwords are hashed with **bcryptjs** and never stored as plain text. Login compares against a dummy hash when the email does not exist, so a wrong email and a wrong password look and take the same.
- Login returns a signed **JSON Web Token** (HS256) that expires after 2 hours. The server will not start if `JWT_SECRET` is missing, shorter than 16 characters, or still the sample value.
- Login is **rate limited** to 10 attempts per 15 minutes for each address, and the error message does not say whether the email or the password was wrong.
- All SQL uses placeholders (no string-built queries).
- Inputs are validated on the server: required fields, length limits, allowed types, non-negative price, valid links, and a list of allowed photo sources. Links starting with `javascript:` and path tricks such as `assets/../` are rejected.
- Uploaded photos are checked by their **real file contents** (the first bytes of the file), not by their name or claimed type, and are saved under random file names.
- Secrets (`JWT_SECRET`, the database password) are kept in the `.env` file, which is listed in `.gitignore`, so it is not uploaded to GitHub.
- The server only serves the `public/` folder, so `.env` and the source code cannot be downloaded.
- The page escapes listing text before showing it, so text typed in the admin form cannot run as code in a visitor's browser.
- **The demo login is public on purpose.** In demo mode the email and password are visible in the page, but they only unlock the demo panel inside the visitor's own browser. They cannot reach the real server or database, whose login uses the hashed password and token described above.

### 5.3 Development Workflow

The code is kept in a GitHub repository (https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2) on the `main` branch. The project went through the stages described in Section 1.1. The work was divided by role. Gzhean Aldric Roxas and Harold Ruiz built the frontend, and Roxas also created the backend and the database. The other members helped by researching and by giving feedback on the web system as it developed. One member set up the repository workflow on GitHub, including the GitHub Actions workflow and the use of branches.

**Automation.** `.github/workflows/pages.yml` runs on every push to `main` (and can be started by hand from the Actions tab). It uploads the `public/` folder and publishes it to GitHub Pages, so the demo updates every time `main` changes. The workflow does not run any tests.

**Testing.** The system is tested by hand. There are no automated tests in the repository.

Useful npm scripts:

| Command | Purpose |
| --- | --- |
| `npm start` | Start the server (website and API) |
| `npm run setup` | Create the database and tables, load the 12 listings, create the first admin |
| `npm run setup:reset` | Drop the listing tables and load the original 12 again (admins are kept) |
| `npm run create-admin -- email "password"` | Add an admin or reset a password |
| `npm run export-static` | Write the listings from the database to `public/data/accommodations.json` |

### 5.4 Setup and Local Deployment (Windows)

1. Install **Node.js** (LTS) from nodejs.org, **MariaDB** (Community Server, Windows MSI) from mariadb.org, and **Git**. During the MariaDB installation, set a root password and write it down. It is installed as a service, so it starts with Windows.
2. Get the code and install the packages:
   ```
   git clone https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2.git
   cd WEBSYS-FINAL-PROJ-G-2
   npm install
   ```
3. Copy `.env.example` to `.env` and fill it in: `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASS` (the MariaDB root password), `DB_NAME=antripolo`, `JWT_SECRET` (a long random string), and `ADMIN_EMAIL` and `ADMIN_PASSWORD` (your admin login, 8 or more characters).
   A random secret can be made with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. Run `npm run setup`. It should print that the database is ready, that 12 listings were loaded, and that the admin account was created.
5. Run `npm start` and open **http://localhost:3000**. The website must be opened through the server and not by double-clicking `index.html` (which would only show the demo mode).
6. Click **Admin** and log in with the email and password from step 3.

The address `http://localhost:3000/api/health` should show `{"ok":true}` when the server and database work. The README has a troubleshooting table for common errors.

### 5.5 Deployment

**A. View-only demo on GitHub Pages (set up in the repository).** GitHub Pages only serves static files, so it cannot run the Express server or the database. For this reason the page has a demo mode (Section 4.1) with the 12 listings built in. To publish it: in the repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**, then push to `main` (or run the workflow from the Actions tab). The site appears at `https://<username>.github.io/<repository-name>/`.

What works in the demo: browsing, search, filters, sorting, details, photos, maps, directions, favorites, compare, and the theme menu. The demo admin (login shown in Section 3.2) lets the whole admin flow be shown, but its changes stay in one browser. Real data, the real login, and photo uploads need the server and the database.

> **Demo status:** Live. GitHub Pages is enabled with GitHub Actions as the source, and the demo is available at https://dric0zz.github.io/WEBSYS-FINAL-PROJ-G-2/

**B. Full system (Express + database) online. Not deployed yet: it currently runs locally (Section 5.4), and the steps below are the plan.** The full system needs a Node.js host that runs `npm start` and a hosted MySQL/MariaDB database:

1. Create a hosted MySQL/MariaDB database and note its host, port, user, password, and database name.
2. On a Node.js host (for example Render or Railway): build command `npm install`, start command `npm start`. Set these environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`, and `TRUST_PROXY=1`. The host provides `PORT` itself.
3. Run `npm run setup` once against the hosted database (from a computer that has the hosted values in `.env`), so the tables, listings, and first admin exist.
4. Use the host's HTTPS address, so that the admin password and token are encrypted on the way to the server.

Things to know before doing this: (1) `db.js` has no option for an encrypted database connection, and many hosted databases require one, so a small code change may be needed (see Section 6). (2) Free MySQL plans change often. As of December 2026, Aiven is retiring its free MySQL plan, and TiDB Cloud Starter offers a free MySQL-compatible database that requires an encrypted connection. (3) Photos uploaded through the admin panel are saved on the host's disk, which many hosts erase when the app restarts or redeploys. The 12 original images are part of the repository, so they are safe. (4) Free plans may put an idle app to sleep, so the first visit can be slow.

## 6. Known Limitations and Proposed Improvements

| Limitation | Proposed improvement |
| --- | --- |
| The full system (Express and database) has not been deployed online. Only the view-only demo is on GitHub Pages | Host the server and a hosted database, following the plan in Section 5.5 |
| `db.js` cannot use an encrypted database connection or a single connection URL, which most hosted databases need | Add TLS and `DATABASE_URL` options |
| The demo data is a copy built into `index.html`, so it must be updated by hand when the listings change. `npm run export-static` only writes `public/data/accommodations.json`, which the page no longer reads | Make the export script update the page's data, or let the page load the JSON file |
| The demo admin login is visible in the page and only changes the visitor's own browser | Keep it labeled as a demo, or hide it behind a switch when the full system is live |
| There are no automated tests, and the only GitHub Actions workflow publishes the demo without running any checks | Add API tests and a workflow that runs them on every push and Pull Request |
| Branches are used, but nothing is checked automatically before changes reach `main`, and the Pages workflow publishes on every push | Require a reviewed Pull Request and passing tests before merging into `main` |
| There is only one kind of account (admin). Admin accounts are created with a command, and there is no password reset | Add an admin management page and a password reset |
| Favorites, the compare list, and the directions starting point are saved only in the visitor's browser | Save favorites per account in the database |
| The page loads all listings and filters them in the browser. This is fast for 12 listings but would be slow with thousands | Use the API filters that already exist, and add pagination |
| Uploaded photos are saved on the server's disk, which many hosts erase on redeploy. In the demo, photos are stored in the browser's limited storage | Use cloud storage (for example Cloudinary or Amazon S3) |
| The admin token is kept in `sessionStorage` and cannot be cancelled before it expires (2 hours) | Use an HTTP-only cookie with a logout that cancels the session |
| The login rate limit is kept in the server's memory, so it resets on restart | Keep the counters in a shared store such as Redis or the database |
| The whole frontend, including the demo data and demo admin, is in one large `index.html` file, which is harder to maintain | Split it into modules or use a framework with a build step |
| Data quality depends on the administrator. A listing is marked "Needs Verification" after 180 days, but nobody is reminded | Show the admin a list of outdated listings, send reminders, and let owners send update requests |
| Only 12 listings are included, and some are incomplete (only 1 of the 12 has a phone number, and 10 have the extra "good to know" details). Each listing has one price per night, not a price range | Collect complete details from the owners, and add price ranges per room type |
| The site depends on Google Maps, Google Fonts, and Facebook, so it needs an internet connection | Add a fallback message, or use an open map library |
| Page addresses use `#` (for example `#accommodation-3`), which search engines and link previews handle poorly | Use real page addresses with server-side routes |
| No booking, reviews, or owner accounts (out of scope in the proposal) | Add booking inquiries, visitor reviews, and owner accounts in a future version |
| Each member has a separate local database, so changes made on one computer do not appear on another | Use one shared hosted database for the group |

## 7. Appendix: Source Code, API Documentation, and Supporting Documents

**A. Source code repository** https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2

**B. API documentation** The API endpoints, request and response examples, and validation rules are in Section 4.2 of this document and in Section 7 of the repository's `README.md`. They are implemented in [`server.js`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/server.js). There is no separate hosted API documentation (for example Swagger) yet.

**C. Database schema** [`db/schema.sql`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/db/schema.sql) (tables, keys, and constraints). The 12 starting listings are in [`db/seed-data.json`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/db/seed-data.json), and [`scripts/setup.js`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/scripts/setup.js) loads them.

**D. Setup guide** [`README.md`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/README.md) (setup, troubleshooting, and the demo) and [`.env.example`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/.env.example) in the repository.

**E. Automation** [`.github/workflows/pages.yml`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/.github/workflows/pages.yml) (publishes the GitHub Pages demo).

**F. Live demo** https://dric0zz.github.io/WEBSYS-FINAL-PROJ-G-2/ (view-only demo mode; the full Express and database version runs locally only)

**G. Other supporting documents**

- Project proposal: *Accommodation Directory for Antipolo, Rizal*, Group 2, ICS-01-304A, Institute of Computer Studies, Rizal Technological University. [`docs/GROUP-2_Project_Proposal.pdf`](https://github.com/dric0zZ/WEBSYS-FINAL-PROJ-G-2/blob/main/docs/GROUP-2_Project_Proposal.pdf)
- System architecture: Section 2 of this document.
