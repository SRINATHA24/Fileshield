# FileShield Project Abbreviations

This document lists all abbreviations and technical terms used in the FileShield secure file sharing application, organized alphabetically for easy reference.

## A
- **AES**: Advanced Encryption Standard (256-bit encryption algorithm used)
- **API**: Application Programming Interface (RESTful endpoints for client-server communication)

## B
- **Base64**: Binary-to-text encoding scheme (used for QR code data storage)

## C
- **CBC**: Cipher Block Chaining (AES encryption mode used in the project)
- **CRUD**: Create, Read, Update, Delete (database operations)

## D
- **DB**: Database (MySQL database instance)
- **DBMS**: Database Management System (MySQL server)

## E
- **ENV**: Environment variables (configuration settings from .env file)
- **Express.js**: Web application framework for Node.js

## F
- **FileShield**: Name of the secure file sharing application

## G
- **Git**: Distributed version control system
- **GUI**: Graphical User Interface (React-based frontend)

## H
- **HOST**: Server host address (localhost or IP address)
- **HTTP**: Hypertext Transfer Protocol (communication protocol)

## I
- **IV**: Initialization Vector (random value for AES encryption)
- **IDS**: Intrusion Detection System (not implemented, but security consideration)

## J
- **JS**: JavaScript (programming language)
- **JSON**: JavaScript Object Notation (data interchange format)
- **JSX**: JavaScript XML (React syntax extension)

## M
- **MFA**: Multi-Factor Authentication (OTP serves as second factor)
- **MIME**: Multipurpose Internet Mail Extensions (file type identifiers)
- **MySQL**: Relational database management system

## N
- **Node.js**: JavaScript runtime environment
- **Nodemailer**: Email sending library for Node.js
- **npm**: Node Package Manager (package management tool)

## O
- **OTP**: One-Time Password (email-based verification system)

## P
- **PNG**: Portable Network Graphics (QR code image format)
- **PORT**: Network port number (server listening port)

## Q
- **QR**: Quick Response (2D barcode for mobile access)

## R
- **React**: JavaScript library for building user interfaces
- **REST**: Representational State Transfer (API design pattern)

## S
- **SFTP**: Secure File Transfer Protocol (not used, but FTP alternative)
- **SHA**: Secure Hash Algorithm (not used, but cryptographic hash)
- **SMTP**: Simple Mail Transfer Protocol (email sending protocol)
- **SQL**: Structured Query Language (database queries)
- **SSL**: Secure Socket Layer (deprecated, replaced by TLS)
- **SVG**: Scalable Vector Graphics (QR code format option)
- **src/**: Source code directory

## T
- **Tailwind CSS**: Utility-first CSS framework
- **TLS**: Transport Layer Security (secure email communication)
- **TOTP**: Time-based One-Time Password (not used, HOTP preferred)
- **TypeScript**: Typed superset of JavaScript

## U
- **UI**: User Interface (frontend application)
- **uploads/**: File upload storage directory
- **UTC**: Coordinated Universal Time (timezone standard)

## V
- **VARCHAR**: Variable-length character string (database data type)
- **Vite**: Next-generation frontend build tool

## Project-Specific Abbreviations Used

### Security & Encryption
- **AES-256-CBC**: Advanced Encryption Standard with 256-bit key in Cipher Block Chaining mode
- **End-to-End Encryption**: Data encrypted on server, decrypted only for verified downloads
- **At-Rest Encryption**: Files encrypted when stored on disk

### Database Schema
- **BIGINT**: Large integer data type (for file sizes)
- **TINYINT**: Small integer (boolean values like verified status)

### File Processing
- **.enc**: Encrypted file extension (custom naming convention)
- **Stream**: Continuous data flow (memory-efficient file processing)

### Authentication
- **OTP Expiry**: Time limit for one-time password validity (10 minutes)
- **File Expiry**: Automatic deletion after 24 hours

### Network & Protocols
- **CORS**: Cross-Origin Resource Sharing (enabled for API access)
- **HTTP Status Codes**: 200 (OK), 400 (Bad Request), 403 (Forbidden), 404 (Not Found), 500 (Server Error)

## Abbreviations NOT Used in This Project

The following common security abbreviations are NOT implemented in FileShield:

- **ECC**: Elliptic Curve Cryptography (RSA preferred for this use case)
- **FTP/FTPS**: File Transfer Protocol (insecure, replaced by HTTPS)
- **GDPR**: General Data Protection Regulation (compliance not specifically implemented)
- **HMAC**: Hash-based Message Authentication Code (not used for OTP)
- **HOTP**: HMAC-based One-Time Password (TOTP not implemented)
- **IPS**: Intrusion Prevention System (not implemented)
- **MFT**: Managed File Transfer (custom implementation instead)
- **RBAC**: Role-Based Access Control (no user roles implemented)
- **RSA**: Rivest–Shamir–Adleman (not used for encryption)
- **VPN**: Virtual Private Network (not required for this application)

## Code-Specific Terms

### Variable Conventions
- **req**: HTTP request object (Express.js convention)
- **res**: HTTP response object (Express.js convention)
- **cb**: Callback function parameter
- **fs**: File System module reference
- **crypto**: Cryptography module reference

### Configuration Files
- **package.json**: npm project configuration
- **.env**: Environment variables file
- **server.js**: Main application entry point
- **config/db.js**: Database configuration

This list represents all abbreviations that are either used in the FileShield codebase, documentation, or are relevant security concepts for the project's context.
