-- Antripolo database schema (MySQL 5.7+ / 8 / MariaDB 10.3+)
-- "npm run setup" creates the database and runs this file for you.

CREATE TABLE IF NOT EXISTS accommodations (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120)  NOT NULL,
  type        ENUM('Resort','Hotel','Inn','Homestay') NOT NULL,
  address     VARCHAR(255)  NOT NULL,
  price       INT UNSIGNED  NOT NULL,                 -- pesos per night
  img         VARCHAR(255)  NOT NULL DEFAULT '',      -- main photo key (e.g. altaroca.jpg)
  description TEXT          NOT NULL,
  rating      DECIMAL(2,1)  NOT NULL DEFAULT 4.0,
  phone       VARCHAR(40)   NOT NULL DEFAULT '',
  facebook    VARCHAR(500)  NOT NULL DEFAULT '',
  info        JSON          NULL,                     -- check-in/out, house rules, nearby, best-for
  updated     DATE          NOT NULL,                 -- last verified; > 180 days = "Needs Verification"
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type (type),
  INDEX idx_price (price)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS amenities (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  accommodation_id INT UNSIGNED NOT NULL,
  label            VARCHAR(100) NOT NULL,
  sort_order       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_amenities_acc FOREIGN KEY (accommodation_id)
    REFERENCES accommodations(id) ON DELETE CASCADE,
  INDEX idx_amenities_acc (accommodation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS photos (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  accommodation_id INT UNSIGNED NOT NULL,
  url              VARCHAR(500) NOT NULL,             -- image key, assets/... path, or https URL
  sort_order       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_photos_acc FOREIGN KEY (accommodation_id)
    REFERENCES accommodations(id) ON DELETE CASCADE,
  INDEX idx_photos_acc (accommodation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,                -- bcrypt hash, never the password itself
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
