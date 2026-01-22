const express = require('express');
const multer = require('multer');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Get network IP for QR code generation
function getNetworkIP() {
    const interfaces = require('os').networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

const NETWORK_IP = getNetworkIP();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = crypto.randomBytes(16).toString('hex');
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// Email transporter
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // Use TLS
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS  // Note: Use Gmail App Password, not regular password
    },
    tls: {
        rejectUnauthorized: false
    }
});

// Verify email transporter connection on startup
transporter.verify((error, success) => {
    if (error) {
        console.error('Email transporter verification failed:', error);
    } else {
        console.log('Email transporter is ready to send messages');
    }
});

// AES Encryption functions
function generateEncryptionKey() {
    return crypto.randomBytes(32); // 256-bit key
}

function encryptFile(fileData, key) {
    const iv = crypto.randomBytes(16); // 128-bit IV
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

    let encrypted = cipher.update(fileData);
    encrypted = Buffer.concat([encrypted, cipher.final()]);

    // Return IV + encrypted data
    return Buffer.concat([iv, encrypted]);
}

function decryptFile(encryptedData, key) {
    const iv = encryptedData.slice(0, 16);
    const encrypted = encryptedData.slice(16);

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    return decrypted;
}

// Stream-based decryption for better performance
function decryptFileStream(encryptedPath, key, res, mimeType, filename) {
    const inputStream = fs.createReadStream(encryptedPath, { start: 16 }); // Skip IV
    const iv = Buffer.alloc(16);
    let ivRead = false;

    // Read IV first
    const ivStream = fs.createReadStream(encryptedPath, { start: 0, end: 15 });
    ivStream.on('data', (chunk) => {
        chunk.copy(iv);
        ivRead = true;
        ivStream.destroy();
    });

    ivStream.on('close', () => {
        if (ivRead) {
            const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

            res.setHeader('Content-Type', mimeType);
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

            inputStream.pipe(decipher).pipe(res);
        }
    });
}

// Routes
app.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // File type validation
        const allowedExtensions = ['.txt', '.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.gif', '.mp4', '.avi', '.mp3', '.wav'];
        const blockedExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.vbs', '.js', '.jar', '.msi'];

        const fileExtension = path.extname(req.file.originalname).toLowerCase();

        // Reject files with no extension
        if (!fileExtension) {
            fs.unlinkSync(req.file.path); // Clean up uploaded file
            return res.status(400).json({ error: 'Files without extensions are not allowed' });
        }

        // Reject blocked file types
        if (blockedExtensions.includes(fileExtension)) {
            fs.unlinkSync(req.file.path); // Clean up uploaded file
            return res.status(400).json({ error: `File type ${fileExtension} is not allowed` });
        }

        // Only allow explicitly allowed extensions
        if (!allowedExtensions.includes(fileExtension)) {
            fs.unlinkSync(req.file.path); // Clean up uploaded file
            return res.status(400).json({ error: 'File type not allowed. Only safe file types (images, PDFs, documents, etc.) are permitted.' });
        }

        // Get file size
        const stats = fs.statSync(req.file.path);
        const fileSize = stats.size;

        // Generate encryption key
        const encryptionKey = generateEncryptionKey();

        // Generate new encrypted filename
        const fileId = crypto.randomBytes(16).toString('hex');
        const encryptedFilename = `${fileId}.enc`;
        const encryptedPath = path.join('uploads', encryptedFilename);

        // Encrypt file using streams for better performance
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', encryptionKey, iv);

        const inputStream = fs.createReadStream(req.file.path);
        const outputStream = fs.createWriteStream(encryptedPath);

        // Prepend IV to the encrypted file
        outputStream.write(iv);

        inputStream.pipe(cipher).pipe(outputStream);

        await new Promise((resolve, reject) => {
            outputStream.on('finish', resolve);
            outputStream.on('error', reject);
        });

        // Remove original unencrypted file
        fs.unlinkSync(req.file.path);

        // Generate QR code for secure link - use localhost for display, network IP for QR
        const secureLink = `http://localhost:${PORT}/secure/${fileId}`;
        const qrLink = `http://${NETWORK_IP}:${PORT}/secure/${fileId}`;
        const qrCodeData = await QRCode.toDataURL(qrLink, { width: 256, margin: 1 });

        // Store in database (include network-accessible secure_link)
        const [result] = await pool.execute(
            'INSERT INTO files (id, original_name, mime_type, size, expiry_time, qr_code, secure_link, encryption_key, encrypted) VALUES (?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL 15 MINUTE, ?, ?, ?, ?)',
            [fileId, req.file.originalname, req.file.mimetype, fileSize, qrCodeData, qrLink, encryptionKey.toString('hex'), 1]
        );

        // Return the network-accessible secure link (qrLink) so the displayed link
        // and the QR point to the same reachable address on the LAN.
        res.json({
            fileId,
            downloadLink: `${req.protocol}://${req.get('host')}/download/${fileId}`,
            secureLink: qrLink,
            qrCode: qrCodeData
        });

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});

app.get('/download/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;

        // Get file from database
        const [files] = await pool.execute(
            'SELECT * FROM files WHERE id = ? AND expiry_time > UTC_TIMESTAMP()',
            [fileId]
        );

        if (!files || files.length === 0) {
            return res.status(404).json({ error: 'File not found or expired' });
        }

        const fileData = files[0];

        if (!fileData.verified) {
            return res.status(403).json({ error: 'File not verified. Please complete OTP verification first.' });
        }

        const encryptedFilename = `${fileId}.enc`;
        const encryptedPath = path.join('uploads', encryptedFilename);

        if (!fs.existsSync(encryptedPath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Update download count
        await pool.execute(
            'UPDATE files SET download_count = download_count + 1 WHERE id = ?',
            [fileId]
        );

        // Decrypt and stream file directly to response
        const encryptionKey = Buffer.from(fileData.encryption_key, 'hex');
        decryptFileStream(encryptedPath, encryptionKey, res, fileData.mime_type, fileData.original_name);

        // Clean up encrypted file after download
        setTimeout(() => {
            try {
                fs.unlinkSync(encryptedPath);
                pool.execute('DELETE FROM files WHERE id = ?', [fileId]);
            } catch (error) {
                console.error('Cleanup error:', error);
            }
        }, 1000);

    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ error: 'Download failed' });
    }
});

app.post('/send-otp', async (req, res) => {
    try {
        const { fileId, email } = req.body;

        if (!fileId || !email) {
            return res.status(400).json({ error: 'File ID and email are required' });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        // Check if environment variables are set
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.error('Email credentials not configured in environment variables');
            return res.status(500).json({ error: 'Email service not configured. Please contact administrator.' });
        }

        // Check if file exists
        const [files] = await pool.execute(
            'SELECT * FROM files WHERE id = ? AND expiry_time > UTC_TIMESTAMP()',
            [fileId]
        );

        if (!files || files.length === 0) {
            return res.status(404).json({ error: 'File not found or expired' });
        }

        // Generate OTP
        const otp = crypto.randomInt(100000, 999999).toString();

        // Store OTP
        await pool.execute(
            'UPDATE files SET email = ?, otp = ?, otp_expiry = UTC_TIMESTAMP() + INTERVAL 10 MINUTE WHERE id = ?',
            [email, otp, fileId]
        );

        // Send email
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'FileShield - Your OTP for File Download',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">FileShield Secure Download</h2>
                    <p>Your one-time password (OTP) for downloading the file is:</p>
                    <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px;">
                        ${otp}
                    </div>
                    <p>This OTP will expire in 10 minutes.</p>
                    <p>If you didn't request this, please ignore this email.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        res.json({ message: 'OTP sent successfully' });

    } catch (error) {
        console.error('Send OTP error:', error);
        // Provide more specific error messages
        let errorMessage = 'Failed to send OTP';
        if (error.code === 'EAUTH') {
            errorMessage = 'Email authentication failed. Please check your email credentials.';
        } else if (error.code === 'ECONNREFUSED') {
            errorMessage = 'Unable to connect to email server. Please try again later.';
        } else if (error.code === 'ENOTFOUND') {
            errorMessage = 'Email server not found. Please check your internet connection.';
        } else if (error.code === 'ETIMEDOUT') {
            errorMessage = 'Email server timeout. Please try again later.';
        } else if (error.message && error.message.includes('Invalid login')) {
            errorMessage = 'Invalid email credentials. Please check your email and app password.';
        } else if (error.message && error.message.includes('Authentication failed')) {
            errorMessage = 'Email authentication failed. Please check your Gmail app password.';
        }
        res.status(500).json({ error: errorMessage });
    }
});

app.post('/verify-otp', async (req, res) => {
    try {
        const { fileId, email, otp } = req.body;

        if (!fileId || !email || !otp) {
            return res.status(400).json({ error: 'File ID, email, and OTP are required' });
        }

        // Get OTP data and check expiry in database using UTC
        const [files] = await pool.execute(
            'SELECT otp, CASE WHEN otp_expiry > UTC_TIMESTAMP() THEN 1 ELSE 0 END as is_valid FROM files WHERE id = ? AND email = ?',
            [fileId, email]
        );

        if (!files || files.length === 0) {
            return res.status(404).json({ error: 'OTP not found' });
        }

        const storedOtp = files[0].otp;
        const isValid = files[0].is_valid;

        if (!isValid) {
            return res.status(400).json({ error: 'OTP has expired' });
        }

        if (storedOtp !== otp) {
            return res.status(400).json({ error: 'Invalid OTP' });
        }

        // Mark as verified
        await pool.execute(
            'UPDATE files SET verified = 1 WHERE id = ?',
            [fileId]
        );

        res.json({ message: 'OTP verified successfully' });

    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({ error: 'Failed to verify OTP' });
    }
});

app.get('/qr/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;

        // Get QR code from database
        const [files] = await pool.execute(
            'SELECT qr_code FROM files WHERE id = ? AND expiry_time > UTC_TIMESTAMP()',
            [fileId]
        );

        if (!files || files.length === 0) {
            return res.status(404).json({ error: 'File not found or expired' });
        }

        const qrCodeData = files[0].qr_code;

        // Convert base64 QR code to buffer and send as PNG
        const qrBuffer = Buffer.from(qrCodeData.replace(/^data:image\/png;base64,/, ''), 'base64');
        res.setHeader('Content-Type', 'image/png');
        res.send(qrBuffer);

    } catch (error) {
        console.error('QR code error:', error);
        res.status(500).json({ error: 'Failed to fetch QR code' });
    }
});

app.get('/secure/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;

        // Check if file exists
        const [files] = await pool.execute(
            'SELECT * FROM files WHERE id = ? AND expiry_time > UTC_TIMESTAMP()',
            [fileId]
        );

        if (!files || files.length === 0) {
            return res.status(404).send('File not found or expired');
        }

        // Serve HTML page for OTP verification
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FileShield - Secure Download</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            background: white;
            border-radius: 10px;
            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
            padding: 40px;
            max-width: 400px;
            width: 100%;
            text-align: center;
        }
        .logo {
            font-size: 2.5em;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 10px;
        }
        .subtitle {
            color: #666;
            margin-bottom: 30px;
        }
        .form-group {
            margin-bottom: 20px;
            text-align: left;
        }
        label {
            display: block;
            margin-bottom: 5px;
            color: #333;
            font-weight: 500;
        }
        input {
            width: 100%;
            padding: 12px;
            border: 2px solid #e1e5e9;
            border-radius: 5px;
            font-size: 16px;
            transition: border-color 0.3s;
            box-sizing: border-box;
        }
        input:focus {
            outline: none;
            border-color: #667eea;
        }
        button {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 12px 30px;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
            transition: transform 0.2s;
            width: 100%;
            margin-bottom: 10px;
        }
        button:hover {
            transform: translateY(-2px);
        }
        button:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
        }
        .message {
            margin-top: 15px;
            padding: 10px;
            border-radius: 5px;
            display: none;
        }
        .success {
            background-color: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        .error {
            background-color: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
        .loading {
            display: inline-block;
            width: 20px;
            height: 20px;
            border: 3px solid #f3f3f3;
            border-top: 3px solid #667eea;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-right: 10px;
        }
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">🔒 FileShield</div>
        <div class="subtitle">Secure File Download</div>

        <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" placeholder="Enter your email" required>
        </div>

        <button id="sendOtpBtn" onclick="sendOTP()">Send OTP</button>

        <div class="form-group" id="otpSection" style="display: none;">
            <label for="otp">Enter OTP</label>
            <input type="text" id="otp" placeholder="Enter 6-digit OTP" maxlength="6" required>
        </div>

        <button id="verifyOtpBtn" onclick="verifyOTP()" style="display: none;">Verify OTP & Download</button>

        <div id="message" class="message"></div>
    </div>

    <script>
        const fileId = '${fileId}';
        let email = '';

        function showMessage(message, type) {
            const messageDiv = document.getElementById('message');
            messageDiv.textContent = message;
            messageDiv.className = 'message ' + type;
            messageDiv.style.display = 'block';
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
        }

        async function sendOTP() {
            email = document.getElementById('email').value;
            if (!email) {
                showMessage('Please enter your email address', 'error');
                return;
            }

            const sendBtn = document.getElementById('sendOtpBtn');
            sendBtn.disabled = true;
            sendBtn.innerHTML = '<div class="loading"></div>Sending...';

            try {
                const response = await fetch('/send-otp', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ fileId, email }),
                });

                const data = await response.json();

                if (response.ok) {
                    showMessage('OTP sent to your email successfully!', 'success');
                    document.getElementById('otpSection').style.display = 'block';
                    document.getElementById('verifyOtpBtn').style.display = 'block';
                    sendBtn.innerHTML = 'Resend OTP';
                } else {
                    showMessage(data.error || 'Failed to send OTP', 'error');
                }
            } catch (error) {
                showMessage('Network error. Please try again.', 'error');
            } finally {
                sendBtn.disabled = false;
            }
        }

        async function verifyOTP() {
            const otp = document.getElementById('otp').value;
            if (!otp || otp.length !== 6) {
                showMessage('Please enter a valid 6-digit OTP', 'error');
                return;
            }

            const verifyBtn = document.getElementById('verifyOtpBtn');
            verifyBtn.disabled = true;
            verifyBtn.innerHTML = '<div class="loading"></div>Verifying...';

            try {
                const response = await fetch('/verify-otp', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ fileId, email, otp }),
                });

                const data = await response.json();

                if (response.ok) {
                    showMessage('OTP verified! Starting download...', 'success');
                    // Redirect to download after a short delay
                    setTimeout(() => {
                        window.location.href = '/download/' + fileId;
                    }, 1000);
                } else {
                    showMessage(data.error || 'Invalid OTP', 'error');
                }
            } catch (error) {
                showMessage('Network error. Please try again.', 'error');
            } finally {
                verifyBtn.disabled = false;
                verifyBtn.innerHTML = 'Verify OTP & Download';
            }
        }

        // Allow Enter key to submit
        document.getElementById('email').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendOTP();
            }
        });

        document.getElementById('otp').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                verifyOTP();
            }
        });
    </script>
</body>
</html>`;
        res.send(html);

    } catch (error) {
        console.error('Secure page error:', error);
        res.status(500).send('Server error');
    }
});

// Cleanup expired files
setInterval(async () => {
    try {
        const [expiredFiles] = await pool.execute('SELECT id FROM files WHERE expiry_time <= UTC_TIMESTAMP()');

        for (const file of expiredFiles) {
            const encryptedPath = path.join('uploads', `${file.id}.enc`);
            try {
                if (fs.existsSync(encryptedPath)) {
                    fs.unlinkSync(encryptedPath);
                }
            } catch (error) {
                console.error(`Error deleting expired file ${file.id}:`, error);
            }
        }

        if (expiredFiles.length > 0) {
            await pool.execute('DELETE FROM files WHERE expiry_time <= UTC_TIMESTAMP()');
        }
    } catch (error) {
        console.error('Cleanup error:', error);
    }
}, 5 * 60 * 1000); // Run every 5 minutes

app.get('/', (req, res) => {
    res.send('FileShield Server is running!');
});

app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
    console.log(`Accessible at http://localhost:${PORT} or http://${NETWORK_IP}:${PORT}`);
});
