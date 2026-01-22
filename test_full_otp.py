import requests
import json

def test_otp_flow():
    """Test the full OTP flow: upload file, send OTP, verify OTP"""

    # Step 1: Upload a file
    print("Step 1: Uploading file...")
    try:
        with open('PRO/test_otp.txt', 'rb') as f:
            files = {'file': f}
            response = requests.post('http://127.0.0.1:5000/upload', files=files)

        if response.status_code != 200:
            print(f"Upload failed: {response.status_code} - {response.text}")
            return

        upload_data = response.json()
        file_id = upload_data['fileId']
        print(f"File uploaded successfully. File ID: {file_id}")

    except Exception as e:
        print(f"Upload error: {str(e)}")
        return

    # Step 2: Send OTP
    print("Step 2: Sending OTP...")
    email = input("Enter your email address to receive OTP: ").strip()
    if not email:
        print("No email provided. Exiting.")
        return

    otp_data = {
        'fileId': file_id,
        'email': email
    }

    try:
        response = requests.post('http://127.0.0.1:5000/send-otp',
                               json=otp_data,
                               headers={'Content-Type': 'application/json'})

        if response.status_code != 200:
            print(f"OTP send failed: {response.status_code} - {response.text}")
            return

        print("OTP sent successfully! Check your email.")

    except Exception as e:
        print(f"OTP send error: {str(e)}")
        return

    # Step 3: Verify OTP
    print("Step 3: Verifying OTP...")
    otp = input("Enter the 6-digit OTP from your email: ").strip()
    if not otp:
        print("No OTP provided. Exiting.")
        return

    verify_data = {
        'fileId': file_id,
        'email': email,
        'otp': otp
    }

    try:
        response = requests.post('http://127.0.0.1:5000/verify-otp',
                               json=verify_data,
                               headers={'Content-Type': 'application/json'})

        if response.status_code == 200:
            print("OTP verified successfully! You can now download the file.")
        else:
            print(f"OTP verification failed: {response.status_code} - {response.text}")

    except Exception as e:
        print(f"OTP verification error: {str(e)}")

if __name__ == "__main__":
    test_otp_flow()
