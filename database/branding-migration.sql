-- Apply once to the existing application database. No existing data is changed.
CREATE TABLE IF NOT EXISTS site_branding (
 id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
 site_name VARCHAR(80) NOT NULL,
 logo MEDIUMTEXT NOT NULL,
 accent_color CHAR(7) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
