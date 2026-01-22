import os
from dotenv import load_dotenv
import logging

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Import the send_email function from app.py
# Note: This assumes app.py is in the same directory
from app import send_email

def test_otp_sending():
    """Test the OTP sending functionality"""
    try:
        # Prompt for test email
        test_email = input("Enter your email address to test OTP sending: ").strip()
        if not test_email:
            print("No email provided. Exiting test.")
            return

        test_otp = "123456"

        logger.info(f"Testing OTP send to {test_email}")

        # Call the send_email function
        send_email(test_email, test_otp)

        logger.info("OTP test completed successfully")
        print("OTP sent successfully! Check your email.")

    except Exception as e:
        logger.error(f"OTP test failed: {str(e)}")
        print(f"OTP test failed: {str(e)}")

if __name__ == "__main__":
    test_otp_sending()
