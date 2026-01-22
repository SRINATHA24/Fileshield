import os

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

def allowed_file(filename, mimetype):
    """Check if file is safe based on extension and MIME type"""
    print(f"Checking file: filename='{filename}', mimetype='{mimetype}'")
    if not filename:
        print("No filename, returning False")
        return False

    # Check extension
    _, ext = os.path.splitext(filename.lower())
    print(f"Extension: '{ext}'")
    if ext not in ALLOWED_EXTENSIONS:
        print(f"Extension '{ext}' not allowed, returning False")
        return False

    # Check MIME type
    print(f"Checking MIME type: '{mimetype}'")
    if mimetype not in ALLOWED_MIME_TYPES:
        print(f"MIME type '{mimetype}' not allowed, returning False")
        return False

    print("File allowed")
    return True

# Test cases
test_cases = [
    ('test.txt', 'text/plain'),
    ('test.pdf', 'application/pdf'),
    ('test.exe', 'application/octet-stream'),
    ('test.bat', 'text/plain'),
    ('fake_exe.txt', 'text/plain'),
    ('test.jpg', 'image/jpeg'),
    ('', 'text/plain'),
    ('test', 'text/plain'),
]

for filename, mimetype in test_cases:
    result = allowed_file(filename, mimetype)
    print(f"Result for {filename}: {result}\n")
