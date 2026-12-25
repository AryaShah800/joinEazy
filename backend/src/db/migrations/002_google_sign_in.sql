-- Google's stable account id ("sub"). Accounts created with Google get a random password_hash.
ALTER TABLE users ADD COLUMN google_id TEXT UNIQUE;
