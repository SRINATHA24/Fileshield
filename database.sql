CREATE DATABASE IF NOT EXISTS fileshield;

USE fileshield;

CREATE TABLE IF NOT EXISTS files (
    id VARCHAR(32) PRIMARY KEY,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size BIGINT NOT NULL,
    expiry_time DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    qr_code TEXT,
    secure_link VARCHAR(255),
    download_count INT DEFAULT 0,
    email VARCHAR(255),
    otp VARCHAR(6),
    otp_expiry DATETIME,
    verified TINYINT(1) DEFAULT 0,
    encryption_key VARCHAR(64),
    encrypted TINYINT(1) DEFAULT 0
);
