const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: '+00:00', // Set timezone to UTC for consistent OTP expiry handling
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;