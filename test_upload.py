import requests
import os

# Test the upload endpoint
def test_upload():
    url = 'http://127.0.0.1:3000/upload'

    # Test 1: Upload a safe file (.txt)
    print("Testing upload of safe file (test.txt)...")
    with open('test.txt', 'w') as f:
        f.write("This is a test file.")
    with open('test.txt', 'rb') as f:
        files = {'file': ('test.txt', f, 'text/plain')}
        response = requests.post(url, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        if response.status_code == 200:
            print("✓ Safe file uploaded successfully")
        else:
            print("✗ Safe file upload failed")

    # Test 2: Attempt to upload a blocked file (.exe)
    print("\nTesting upload of blocked file (test.exe)...")
    with open('test.exe', 'wb') as f:
        f.write(b'\x4D\x5A\x90\x00\x03\x00\x00\x00')  # Minimal EXE header
    with open('test.exe', 'rb') as f:
        files = {'file': ('test.exe', f, 'application/octet-stream')}
        response = requests.post(url, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        if response.status_code == 400 and 'File type .exe is not allowed' in response.json().get('error', ''):
            print("✓ Blocked file correctly rejected")
        else:
            print("✗ Blocked file was not rejected")

    # Test 3: Upload another safe file (.pdf) - simulate with text file
    print("\nTesting upload of safe file (test.pdf)...")
    with open('test.pdf', 'w') as f:
        f.write("%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Hello World) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000058 00000 n\n0000000115 00000 n\n0000000200 00000 n\ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n284\n%%EOF")
    with open('test.pdf', 'rb') as f:
        files = {'file': ('test.pdf', f, 'application/pdf')}
        response = requests.post(url, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        if response.status_code == 200:
            print("✓ Safe file (.pdf) uploaded successfully")
        else:
            print("✗ Safe file (.pdf) upload failed")

    # Test 4: Upload file with no extension
    print("\nTesting upload of file with no extension...")
    with open('test_no_ext', 'w') as f:
        f.write("This is a test file with no extension.")
    with open('test_no_ext', 'rb') as f:
        files = {'file': ('test_no_ext', f, 'text/plain')}
        response = requests.post(url, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        if response.status_code == 400 and 'Files without extensions are not allowed' in response.json().get('error', ''):
            print("✓ File with no extension correctly rejected")
        else:
            print("✗ File with no extension was not rejected")

    # Clean up test files
    for filename in ['test.txt', 'test.exe', 'test.pdf', 'test_no_ext']:
        if os.path.exists(filename):
            os.remove(filename)

if __name__ == '__main__':
    test_upload()
