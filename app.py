from flask import Flask, request, jsonify, send_file, render_template_string
from flask_cors import CORS
import os
import uuid
import time
from datetime import datetime, timedelta, timezone
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import qrcode
import io
import socket
from werkzeug.utils import secure_filename
from db_config import execute_query
from dotenv import load_dotenv
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import padding
import base64
import logging

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB

# Allowed file types for safety
ALLOWED_MIME_TYPES = {
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'text/plain', 'text/csv',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip', 'application/x-zip-compressed'
}

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.txt', '.csv', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip'}

# Blocked extensions for security
BLOCKED_EXTENSIONS = {'.exe', '.bat', '.cmd', '.com', '.scr', '.pif', '.vbs', '.js', '.jar', '.msi', '.dll', '.sys', '.drv'}

def allowed_file(filename, mimetype):
    """Check if file is safe based on extension and MIME type"""
    if not filename:
        return False

    # Check extension
    _, ext = os.path.splitext(filename.lower())

    # Block dangerous extensions explicitly
    if ext in BLOCKED_EXTENSIONS:
        return False

    if ext not in ALLOWED_EXTENSIONS:
        return False

    # Check MIME type
    if mimetype not in ALLOWED_MIME_TYPES:
        return False

    return True

# Email configuration
EMAIL_USER = os.getenv('EMAIL_USER')
EMAIL_PASS = os.getenv('EMAIL_PASS')

# Progress tracking
progress_tracker = {}

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

def generate_encryption_key():
    """Generate a random 256-bit key for AES encryption"""
    return os.urandom(32)

def encrypt_file(file_data, key):
    """Encrypt file data using AES-256-CBC"""
    # Generate a random IV
    iv = os.urandom(16)

    # Create cipher
    cipher = Cipher(algorithms.AES(key), modes.CBC(iv), backend=default_backend())
    encryptor = cipher.encryptor()

    # Pad the data
    padder = padding.PKCS7(algorithms.AES.block_size).padder()
    padded_data = padder.update(file_data) + padder.finalize()

    # Encrypt
    encrypted_data = encryptor.update(padded_data) + encryptor.finalize()

    # Return IV + encrypted data
    return iv + encrypted_data

def decrypt_file(encrypted_data, key):
    """Decrypt file data using AES-256-CBC"""
    # Extract IV from the beginning
    iv = encrypted_data[:16]
    actual_encrypted_data = encrypted_data[16:]

    # Create cipher
    cipher = Cipher(algorithms.AES(key), modes.CBC(iv), backend=default_backend())
    decryptor = cipher.decryptor()

    # Decrypt
    decrypted_padded = decryptor.update(actual_encrypted_data) + decryptor.finalize()

    # Unpad
    unpadder = padding.PKCS7(algorithms.AES.block_size).unpadder()
    decrypted_data = unpadder.update(decrypted_padded) + unpadder.finalize()

    return decrypted_data

def send_email(to_email, otp):
    """Send OTP email via Gmail SMTP with error handling"""
    try:
        # Validate credentials
        if not EMAIL_USER or not EMAIL_PASS:
            logger.error("Email credentials not configured in environment variables")
            raise ValueError("Email credentials not configured")
        
        msg = MIMEMultipart()
        msg['From'] = EMAIL_USER
        msg['To'] = to_email
        msg['Subject'] = 'FileShield - Your OTP for File Download'

        html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">FileShield Secure Download</h2>
            <p>Your one-time password (OTP) for downloading the file is:</p>
            <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px;">
                {otp}
            </div>
            <p>This OTP will expire in 5 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
        </div>
        """

        msg.attach(MIMEText(html, 'html'))

        logger.info(f"Attempting to send OTP email to {to_email}")
        
        # Use context manager for SMTP connection
        server = smtplib.SMTP('smtp.gmail.com', 587, timeout=10)
        server.set_debuglevel(0)
        
        try:
            server.starttls()
            logger.info("TLS connection established")
            
            server.login(EMAIL_USER, EMAIL_PASS)
            logger.info(f"Successfully logged in as {EMAIL_USER}")
            
            text = msg.as_string()
            server.sendmail(EMAIL_USER, to_email, text)
            logger.info(f"OTP email sent successfully to {to_email}")
            
        except smtplib.SMTPAuthenticationError as auth_error:
            logger.error(f"SMTP Authentication failed: {str(auth_error)}")
            raise
        except smtplib.SMTPException as smtp_error:
            logger.error(f"SMTP error occurred: {str(smtp_error)}")
            raise
        finally:
            server.quit()
            
    except smtplib.SMTPAuthenticationError:
        logger.error("Failed to authenticate with Gmail. Check EMAIL_USER and EMAIL_PASS in .env")
        raise Exception("Email authentication failed. Please check email credentials.")
    except smtplib.SMTPException as e:
        logger.error(f"SMTP error: {str(e)}")
        raise Exception(f"Failed to send email: {str(e)}")
    except Exception as e:
        logger.error(f"Unexpected error sending email: {str(e)}")
        raise

@app.route('/progress/<upload_id>', methods=['GET'])
def get_progress(upload_id):
    progress = progress_tracker.get(upload_id, 0)
    return jsonify({'progress': progress})

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    # Check if file is safe
    if not allowed_file(file.filename, file.mimetype):
        return jsonify({'error': 'File type not allowed. Only safe file types (images, PDFs, documents, etc.) are permitted.'}), 400

    if file:
        upload_id = str(uuid.uuid4())
        progress_tracker[upload_id] = 0

        # Get file size
        file_size = file.content_length or 0

        # Generate encryption key
        encryption_key = generate_encryption_key()

        # Generate unique filename
        file_id = str(uuid.uuid4()).replace('-', '')
        encrypted_filename = f"{file_id}.enc"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], encrypted_filename)

        # Stream-based encryption to avoid loading entire file into memory
        iv = os.urandom(16)
        cipher = Cipher(algorithms.AES(encryption_key), modes.CBC(iv), backend=default_backend())
        encryptor = cipher.encryptor()
        padder = padding.PKCS7(algorithms.AES.block_size).padder()

        chunk_size = 64 * 1024  # 64KB chunks
        bytes_read = 0

        with open(file_path, 'wb') as f:
            # Write IV first
            f.write(iv)

            while True:
                chunk = file.stream.read(chunk_size)
                if not chunk:
                    break

                bytes_read += len(chunk)

                # Update progress
                if file_size > 0:
                    progress_tracker[upload_id] = int((bytes_read / file_size) * 100)

                # Encrypt chunk
                if len(chunk) == chunk_size:
                    # Not the last chunk, encrypt without padding
                    encrypted_chunk = encryptor.update(chunk)
                else:
                    # Last chunk, pad and finalize
                    padded_chunk = padder.update(chunk) + padder.finalize()
                    encrypted_chunk = encryptor.update(padded_chunk) + encryptor.finalize()

                f.write(encrypted_chunk)

        # Ensure progress is 100%
        progress_tracker[upload_id] = 100

        # Generate expiry time (15 minutes for testing)
        expiry_time = datetime.now() + timedelta(minutes=15)

        # Get port
        port = os.getenv('PORT', '5000')
        download_link = f'http://localhost:{port}/download/{file_id}'
        secure_link = f'http://localhost:{port}/secure/{file_id}'

        # Generate QR code
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(secure_link)
        qr.make(fit=True)
        img = qr.make_image(fill='black', back_color='white')
        qr_buffer = io.BytesIO()
        img.save(qr_buffer, format='PNG')
        qr_code_data = base64.b64encode(qr_buffer.getvalue()).decode()

        # Save to database
        execute_query(
            'INSERT INTO files (id, original_name, mime_type, size, expiry_time, qr_code, encryption_key, encrypted) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)',
            [file_id, file.filename, file.mimetype, file_size, expiry_time, qr_code_data, encryption_key.hex(), 1]
        )

        # Clean up progress tracker
        time.sleep(60)  # Keep for 1 minute
        if upload_id in progress_tracker:
            del progress_tracker[upload_id]

        return jsonify({
            'fileId': file_id,
            'downloadLink': download_link,
            'secureLink': secure_link,
            'qrCode': f"data:image/png;base64,{qr_code_data}",
            'uploadId': upload_id
        })

@app.route('/download/<file_id>', methods=['GET'])
def download_file(file_id):
    # Get file from database
    files = execute_query(
        'SELECT * FROM files WHERE id = %s AND expiry_time > NOW()',
        [file_id]
    )

    if not files:
        return jsonify({'error': 'File not found or expired'}), 404

    file_data = files[0]

    if not file_data['verified']:
        return jsonify({'error': 'File not verified. Please complete OTP verification first.'}), 403

    encrypted_filename = f"{file_id}.enc"
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], encrypted_filename)

    if not os.path.exists(file_path):
        return jsonify({'error': 'File not found'}), 404

    # Update download count
    execute_query(
        'UPDATE files SET download_count = download_count + 1 WHERE id = %s',
        [file_id]
    )

    # Stream-based decryption for better performance
    def generate_decrypted_stream():
        encryption_key = bytes.fromhex(file_data['encryption_key'])

        # Read IV from the beginning of the file
        with open(file_path, 'rb') as f:
            iv = f.read(16)

        # Create cipher for decryption
        cipher = Cipher(algorithms.AES(encryption_key), modes.CBC(iv), backend=default_backend())
        decryptor = cipher.decryptor()
        unpadder = padding.PKCS7(algorithms.AES.block_size).unpadder()

        chunk_size = 64 * 1024  # 64KB chunks
        with open(file_path, 'rb') as f:
            f.seek(16)  # Skip IV

            while True:
                chunk = f.read(chunk_size)
                if not chunk:
                    break

                # Decrypt chunk
                decrypted_chunk = decryptor.update(chunk)

                # If this is the last chunk, finalize and unpad
                if len(chunk) < chunk_size:
                    decrypted_chunk += decryptor.finalize()
                    decrypted_chunk = unpadder.update(decrypted_chunk) + unpadder.finalize()

                yield decrypted_chunk

    # Schedule cleanup
    def cleanup():
        time.sleep(1)
        try:
            os.remove(file_path)
            execute_query('DELETE FROM files WHERE id = %s', [file_id])
        except Exception as e:
            print(f"Error cleaning up: {e}")

    import threading
    threading.Thread(target=cleanup).start()

    # Return streaming response
    def generate():
        for chunk in generate_decrypted_stream():
            yield chunk

    return app.response_class(
        generate(),
        mimetype=file_data['mime_type'],
        headers={
            'Content-Disposition': f'attachment; filename="{file_data["original_name"]}"'
        }
    )

@app.route('/send-otp', methods=['POST'])
def send_otp():
    try:
        data = request.get_json()
        file_id = data.get('fileId')
        email = data.get('email')

        if not file_id or not email:
            logger.warning(f"Missing required parameters - fileId: {file_id}, email: {email}")
            return jsonify({'error': 'File ID and email are required'}), 400

        # Validate email format
        if '@' not in email or '.' not in email:
            logger.warning(f"Invalid email format: {email}")
            return jsonify({'error': 'Invalid email format'}), 400

        # Check if file exists
        files = execute_query(
            'SELECT * FROM files WHERE id = %s AND expiry_time > NOW()',
            [file_id]
        )

        if not files:
            logger.warning(f"File not found or expired: {file_id}")
            return jsonify({'error': 'File not found or expired'}), 404

        # Generate OTP
        otp = str(uuid.uuid4().int)[:6]
        otp_expiry = datetime.now() + timedelta(minutes=5)

        logger.info(f"Generated OTP for file {file_id}: {otp}, expiry: {otp_expiry}")

        # Store OTP
        execute_query(
            'UPDATE files SET email = %s, otp = %s, otp_expiry = %s WHERE id = %s',
            [email, otp, otp_expiry, file_id]
        )

        try:
            send_email(email, otp)
            logger.info(f"OTP sent successfully to {email} for file {file_id}")
            return jsonify({'message': 'OTP sent successfully'})
        except Exception as email_error:
            logger.error(f"Failed to send OTP email: {str(email_error)}")
            return jsonify({'error': f'Failed to send OTP: {str(email_error)}'}), 500
            
    except Exception as e:
        logger.error(f"Unexpected error in send_otp: {str(e)}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@app.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json()
    file_id = data.get('fileId')
    email = data.get('email')
    otp = data.get('otp')

    if not all([file_id, email, otp]):
        return jsonify({'error': 'File ID, email, and OTP are required'}), 400

    # Get OTP data
    files = execute_query(
        'SELECT otp, otp_expiry FROM files WHERE id = %s AND email = %s',
        [file_id, email]
    )

    if not files:
        return jsonify({'error': 'OTP not found'}), 404

    stored_otp = files[0]['otp']
    otp_expiry = files[0]['otp_expiry']

    if datetime.now() > otp_expiry:
        return jsonify({'error': 'OTP has expired'}), 400

    if stored_otp != otp:
        return jsonify({'error': 'Invalid OTP'}), 400

    # Mark as verified
    execute_query(
        'UPDATE files SET verified = 1 WHERE id = %s',
        [file_id]
    )

    return jsonify({'message': 'OTP verified successfully'})

@app.route('/secure/<file_id>', methods=['GET'])
def secure_download_page(file_id):
    # Check if file exists
    files = execute_query(
        'SELECT * FROM files WHERE id = %s AND expiry_time > NOW()',
        [file_id]
    )

    if not files:
        return 'File not found or expired', 404

    html = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>FileShield - Secure Download</title>
        <style>
            body {{ font-family: Arial, sans-serif; max-width: 400px; margin: 50px auto; padding: 20px; }}
            .container {{ border: 1px solid #ddd; padding: 20px; border-radius: 8px; }}
            input, button {{ width: 100%; padding: 10px; margin: 10px 0; }}
            button {{ background: #007bff; color: white; border: none; cursor: pointer; }}
            button:hover {{ background: #0056b3; }}
            .message {{ margin: 10px 0; padding: 10px; border-radius: 4px; }}
            .success {{ background: #d4edda; color: #155724; }}
            .error {{ background: #f8d7da; color: #721c24; }}
        </style>
    </head>
    <body>
        <div class="container">
            <h2>🔒 Secure File Download</h2>
            <p>Enter your email and the OTP sent to download the file.</p>

            <div id="message"></div>

            <input type="email" id="email" placeholder="Enter your email" required>
            <input type="text" id="otp" placeholder="Enter 6-digit OTP" maxlength="6" required>

            <button onclick="sendOTP()">Send OTP</button>
            <button onclick="verifyOTP()">Verify & Download</button>
        </div>

        <script>
            const fileId = '{file_id}';

            async function sendOTP() {{
                const email = document.getElementById('email').value;
                if (!email) {{
                    showMessage('Please enter your email', 'error');
                    return;
                }}

                try {{
                    const response = await fetch('/send-otp', {{
                        method: 'POST',
                        headers: {{ 'Content-Type': 'application/json' }},
                        body: JSON.stringify({{ fileId, email }})
                    }});

                    const data = await response.json();
                    if (response.ok) {{
                        showMessage('OTP sent to your email!', 'success');
                    }} else {{
                        showMessage(data.error, 'error');
                    }}
                }} catch (error) {{
                    showMessage('Failed to send OTP', 'error');
                }}
            }}

            async function verifyOTP() {{
                const email = document.getElementById('email').value;
                const otp = document.getElementById('otp').value;

                if (!email || !otp) {{
                    showMessage('Please enter email and OTP', 'error');
                    return;
                }}

                try {{
                    const response = await fetch('/verify-otp', {{
                        method: 'POST',
                        headers: {{ 'Content-Type': 'application/json' }},
                        body: JSON.stringify({{ fileId, email, otp }})
                    }});

                    const data = await response.json();
                    if (response.ok) {{
                        showMessage('Verification successful! Downloading file...', 'success');
                        setTimeout(() => {{
                            window.location.href = '/download/{file_id}';
                        }}, 1000);
                    }} else {{
                        showMessage(data.error, 'error');
                    }}
                }} catch (error) {{
                    showMessage('Verification failed', 'error');
                }}
            }}

            function showMessage(text, type) {{
                const messageDiv = document.getElementById('message');
                messageDiv.className = 'message ' + type;
                messageDiv.textContent = text;
            }}
        </script>
    </body>
    </html>
    """

    return render_template_string(html)

@app.route('/qr/<file_id>', methods=['GET'])
def get_qr_code(file_id):
    files = execute_query(
        'SELECT qr_code FROM files WHERE id = %s AND expiry_time > NOW()',
        [file_id]
    )

    if not files:
        return jsonify({'error': 'QR code not found or expired'}), 404

    qr_code_data = files[0]['qr_code']
    if not qr_code_data or not qr_code_data.startswith('data:image/png;base64,'):
        return jsonify({'error': 'Invalid QR code data'}), 500

    # Decode base64 to bytes
    qr_bytes = base64.b64decode(qr_code_data.split(',')[1])
    qr_buffer = io.BytesIO(qr_bytes)

    return send_file(qr_buffer, mimetype='image/png')

# Cleanup expired files
def cleanup_expired_files():
    while True:
        try:
            expired_files = execute_query('SELECT id, original_name FROM files WHERE expiry_time <= NOW()')

            for file_data in expired_files:
                file_path = os.path.join(app.config['UPLOAD_FOLDER'], file_data['id'] + '.enc')
                try:
                    if os.path.exists(file_path):
                        os.remove(file_path)
                except Exception as e:
                    print(f"Error deleting expired file {file_data['id']}: {e}")

            if expired_files:
                execute_query('DELETE FROM files WHERE expiry_time <= NOW()')

        except Exception as e:
            print(f"Error in cleanup: {e}")

        time.sleep(300)  # Run every 5 minutes

import threading
cleanup_thread = threading.Thread(target=cleanup_expired_files, daemon=True)
cleanup_thread.start()

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
