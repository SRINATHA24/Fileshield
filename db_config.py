import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv('DB_HOST'),
        user=os.getenv('DB_USER'),
        password=os.getenv('DB_PASSWORD'),
        database=os.getenv('DB_NAME')
    )

def execute_query(query, params=None):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(query, params or ())
        if query.strip().upper().startswith('SELECT'):
            result = cursor.fetchall()
        else:
            # For non-SELECT queries that return results (like SHOW TABLES), fetch the results
            try:
                result = cursor.fetchall()
            except:
                result = []
            # Consume any additional result sets
            try:
                while cursor.nextset():
                    pass
            except:
                pass
            # Commit only if there are no unread results
            try:
                conn.commit()
            except:
                pass
        return result
    except Exception as e:
        # Handle unread result error by consuming results
        try:
            while cursor.nextset():
                pass
        except:
            pass
        raise e
    finally:
        try:
            cursor.close()
        except:
            pass
        try:
            conn.close()
        except:
            pass
