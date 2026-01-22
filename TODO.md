# TODO: Fix QR Code Issue

- [x] Edit app.py in the /upload route to change download_link and secure_link to use 'localhost' instead of get_local_ip()
- [x] Edit server.js in the /upload route to change secure_link to use 'localhost' instead of NETWORK_IP
- [x] Edit server.js to use network IP for QR code generation while keeping localhost for display links
- [ ] Test the QR code functionality by uploading a file and scanning the QR to ensure it opens the secure download page
