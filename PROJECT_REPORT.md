# FileShield - Secure File Sharing Application

## Project Overview

FileShield is a comprehensive secure file sharing application that allows users to upload, encrypt, and share files with OTP (One-Time Password) verification. The application ensures end-to-end security through AES-256 encryption, automatic file expiry, and secure download mechanisms.

## Features

### Core Functionality
- **File Upload**: Support for multiple file types with validation
- **AES-256 Encryption**: Automatic encryption of uploaded files
- **Secure Download Links**: Time-limited download URLs
- **OTP Verification**: Email-based OTP for file access
- **QR Code Generation**: QR codes for easy mobile access
- **Auto-Expiry**: Files automatically expire after 24 hours
- **File Type Validation**: Restricts dangerous file types
- **Progress Tracking**: Real-time upload progress indication

### Security Features
- End-to-end AES-256-CBC encryption
- Secure file storage with unique encryption keys
- OTP-based access control via email
- Automatic file cleanup after download/expiry
- File type restrictions to prevent malware
- Network IP detection for QR code generation

### User Experience
- Modern React-based frontend with responsive design
- Drag-and-drop file upload interface
- Real-time progress indicators
- Mobile-friendly QR code access
- Intuitive OTP verification flow

## Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js v5.1.0
- **Database**: MySQL 8.x
- **Authentication**: Nodemailer with Gmail SMTP
- **Encryption**: Node.js crypto module (AES-256-CBC)
- **File Processing**: Multer for multipart uploads
- **QR Generation**: qrcode npm package

### Frontend
- **Framework**: React 18.2.0 with TypeScript
- **Build Tool**: Vite 5.0.0
- **UI Components**: Lucide React icons
- **QR Display**: qrcode.react
- **Styling**: Tailwind CSS v4.1.14

### Development Tools
- **Version Control**: Git
- **Package Management**: npm
- **Development Server**: Nodemon
- **Environment Management**: dotenv

## Architecture

### System Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │  Express Backend │    │    MySQL DB     │
│                 │◄──►│                 │◄──►│                 │
│ - File Upload   │    │ - API Endpoints │    │ - File Metadata │
│ - OTP Verification│  │ - File Encryption│  │ - User Sessions  │
│ - QR Code Display│  │ - Email Service  │    │ - OTP Storage   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### File Flow
1. User uploads file through React frontend
2. File is validated and encrypted on backend
3. Encrypted file stored on disk with metadata in database
4. QR code and secure link generated
5. User receives download link and QR code
6. Recipient scans QR or uses link
7. OTP sent to email for verification
8. After verification, file is decrypted and downloaded
9. Original encrypted file is deleted after download

## Database Schema

### Files Table
```sql
CREATE TABLE files (
    id VARCHAR(32) PRIMARY KEY,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size BIGINT NOT NULL,
    expiry_time DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    qr_code TEXT,
    download_count INT DEFAULT 0,
    email VARCHAR(255),
    otp VARCHAR(6),
    otp_expiry DATETIME,
    verified TINYINT(1) DEFAULT 0,
    encryption_key VARCHAR(64),
    encrypted TINYINT(1) DEFAULT 0
);
```

### Key Fields Explanation
- **id**: Unique file identifier (32-character hex)
- **original_name**: Original filename
- **mime_type**: File MIME type
- **size**: File size in bytes
- **expiry_time**: UTC timestamp for file expiry
- **qr_code**: Base64 encoded QR code image
- **email**: Recipient email for OTP
- **otp**: 6-digit OTP code
- **otp_expiry**: OTP expiry timestamp
- **verified**: OTP verification status
- **encryption_key**: AES encryption key (hex)
- **encrypted**: Encryption status flag

## Implementation Details

### Encryption Implementation
```javascript
// AES-256-CBC encryption with random IV
function generateEncryptionKey() {
    return crypto.randomBytes(32); // 256-bit key
}

function encryptFile(fileData, key) {
    const iv = crypto.randomBytes(16); // 128-bit IV
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(fileData);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return Buffer.concat([iv, encrypted]); // IV + encrypted data
}
```

### OTP Generation
```javascript
// 6-digit random OTP
const otp = crypto.randomInt(100000, 999999).toString();
```

### File Validation
- **Allowed Extensions**: txt, pdf, doc, docx, jpg, jpeg, png, gif, mp4, avi, mp3, wav
- **Blocked Extensions**: exe, bat, cmd, scr, pif, com, vbs, js, jar, msi
- **Size Limit**: 100MB per file

### Email Configuration
- Uses Gmail SMTP with app password authentication
- HTML email templates with OTP display
- Error handling for authentication failures

## Security Measures

### Data Protection
- Files encrypted at rest using AES-256-CBC
- Unique encryption keys per file
- Secure key storage in database
- Automatic file deletion after download

### Access Control
- OTP-based verification for downloads
- Time-limited access (24 hours)
- Email verification requirement
- File type restrictions

### Network Security
- CORS enabled for cross-origin requests
- Input validation and sanitization
- Secure headers and error handling

## Testing Results

### Completed Tests
- ✅ File upload endpoint working correctly
- ✅ OTP sending endpoint returns "OTP sent successfully"
- ✅ OTP verification endpoint working correctly
- ✅ File download after OTP verification successful
- ✅ Downloaded file matches original file content
- ✅ Error handling provides specific messages for authentication failures
- ✅ OTP expiry now correctly accounts for timezone differences
- ✅ Database timezone set to UTC, fixing OTP verification failures

### Resolved Issues
- **OTP Email Sending**: Fixed Gmail SMTP configuration
- **OTP Expiry Timezone**: Corrected UTC conversion logic
- **OTP Verification Failure**: Updated database timezone settings

## API Endpoints

### File Operations
- `POST /upload`: Upload and encrypt file
- `GET /download/:fileId`: Download decrypted file (OTP required)
- `GET /qr/:fileId`: Get QR code image
- `GET /secure/:fileId`: OTP verification page

### OTP Operations
- `POST /send-otp`: Send OTP to email
- `POST /verify-otp`: Verify OTP code

## Deployment Considerations

### Environment Variables
```env
PORT=3000
HOST=0.0.0.0
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=fileshield
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### Production Setup
1. Configure production database
2. Set up Gmail app password
3. Configure file storage directory
4. Set up reverse proxy (nginx)
5. Enable SSL/TLS
6. Configure firewall rules

## Future Enhancements

### Planned Features
- User authentication and accounts
- File sharing with multiple recipients
- Admin dashboard for file management
- Cloud storage integration
- Advanced encryption options
- File versioning
- Bulk upload functionality

### Performance Improvements
- Implement file chunking for large files
- Add Redis for session management
- Implement CDN for static assets
- Database connection pooling optimization

### Security Enhancements
- Implement rate limiting
- Add file integrity checks
- Two-factor authentication
- Audit logging
- GDPR compliance features

## Conclusion

FileShield represents a robust, secure file sharing solution that prioritizes user privacy and data protection. The application successfully implements end-to-end encryption, secure access controls, and user-friendly interfaces. The modular architecture allows for easy maintenance and future enhancements.

The project demonstrates proficiency in full-stack development, security best practices, and modern web technologies. All core functionality has been implemented and tested, providing a solid foundation for production deployment.

---

**Project Status**: ✅ Completed and Fully Functional
**Last Updated**: December 2024
**Version**: 1.0.0
