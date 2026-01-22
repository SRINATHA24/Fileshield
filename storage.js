const fs = require('fs');
const path = require('path');

let files = [];
const storageFile = path.join(__dirname, 'files.json');

function loadFiles() {
    try {
        if (fs.existsSync(storageFile)) {
            files = JSON.parse(fs.readFileSync(storageFile, 'utf8'));
        }
    } catch (err) {
        console.error('Error loading files.json:', err);
        files = [];
    }
}

function saveFiles() {
    try {
        fs.writeFileSync(storageFile, JSON.stringify(files, null, 2));
    } catch (err) {
        console.error('Error saving files.json:', err);
    }
}

loadFiles();

module.exports = {
    execute: async (query, params = []) => {
        console.log('Executing query:', query, 'with params:', params);
        try {
            if (query.includes('INSERT INTO files')) {
                const [id, original_name, mime_type, size, expiry_time, qr_code, encryption_key, encrypted] = params;
                files.push({
                    id,
                    original_name,
                    mime_type,
                    size,
                    expiry_time,
                    qr_code,
                    download_count: 0,
                    created_at: new Date().toISOString(),
                    email: null,
                    otp: null,
                    otp_expiry: null,
                    verified: false,
                    encryption_key,
                    encrypted
                });
                saveFiles();
                return [{}];
            } else if (query.includes('SELECT * FROM files WHERE id = ? AND expiry_time > datetime("now")')) {
                const [id] = params;
                const now = new Date();
                const file = files.find(f => f.id === id && new Date(f.expiry_time) > now);
                return file ? [file] : [];
            } else if (query.includes('UPDATE files SET download_count = download_count + 1 WHERE id = ?')) {
                const [id] = params;
                const file = files.find(f => f.id === id);
                if (file) {
                    file.download_count += 1;
                    saveFiles();
                }
                return [{}];
            } else if (query.includes('DELETE FROM files WHERE id = ?')) {
                const [id] = params;
                files = files.filter(f => f.id !== id);
                saveFiles();
                return [{}];
            } else if (query.includes('SELECT id FROM files WHERE expiry_time <= datetime("now")')) {
                const now = new Date();
                const expired = files.filter(f => new Date(f.expiry_time) <= now).map(f => ({ id: f.id }));
                return expired;
            } else if (query.includes('DELETE FROM files WHERE expiry_time <= datetime("now")')) {
                const now = new Date();
                files = files.filter(f => new Date(f.expiry_time) > now);
                saveFiles();
                return [{}];
            } else if (query.includes('SELECT qr_code FROM files WHERE id = ? AND expiry_time > datetime("now")')) {
                const [id] = params;
                const now = new Date();
                const file = files.find(f => f.id === id && new Date(f.expiry_time) > now);
                return file ? [{ qr_code: file.qr_code }] : [];
            } else if (query.includes('UPDATE files SET email = ?, otp = ?, otp_expiry = ? WHERE id = ?')) {
                const [email, otp, otp_expiry, id] = params;
                const file = files.find(f => f.id === id);
                if (file) {
                    file.email = email;
                    file.otp = otp;
                    file.otp_expiry = otp_expiry;
                    saveFiles();
                }
                return [{}];
            } else if (query.includes('SELECT otp, otp_expiry FROM files WHERE id = ? AND email = ?')) {
                const [id, email] = params;
                const file = files.find(f => f.id === id && f.email === email);
                return file ? [{ otp: file.otp, otp_expiry: file.otp_expiry }] : [];
            } else if (query.includes('UPDATE files SET verified = 1 WHERE id = ?')) {
                const [id] = params;
                const file = files.find(f => f.id === id);
                if (file) {
                    file.verified = 1;
                    saveFiles();
                }
                return [{}];
            } else if (query.includes('UPDATE files SET encryption_key = ?, encrypted = 1 WHERE id = ?')) {
                const [encryption_key, id] = params;
                const file = files.find(f => f.id === id);
                if (file) {
                    file.encryption_key = encryption_key;
                    file.encrypted = true;
                    saveFiles();
                }
                return [{}];
            }
            return [];
        } catch (error) {
            console.error('Error executing query:', error);
            return [];
        }
    }
};
