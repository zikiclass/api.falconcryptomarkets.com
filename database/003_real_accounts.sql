-- Account profile and authenticator enrollment. Back up before importing.
-- No accounts or real assets are created by this migration.
CREATE TABLE IF NOT EXISTS account_profiles (
 user_id BIGINT UNSIGNED PRIMARY KEY,
 country_code CHAR(2) NOT NULL,
 phone_e164 VARCHAR(16) NOT NULL,
 CONSTRAINT account_profile_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS user_mfa (
 user_id BIGINT UNSIGNED PRIMARY KEY,
 encrypted_secret TEXT NOT NULL,
 last_counter BIGINT NOT NULL DEFAULT -1,
 enabled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT user_mfa_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
