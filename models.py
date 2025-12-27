import json
import os
from datetime import datetime, timedelta
import uuid

def load_json(filename):
    """Load JSON data from file"""
    filepath = os.path.join('data', filename)
    if not os.path.exists(filepath):
        return {}
    with open(filepath, 'r') as f:
        return json.load(f)

def save_json(filename, data):
    """Save data to JSON file"""
    filepath = os.path.join('data', filename)
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

def init_json_files():
    """Initialize JSON files if they don't exist"""
    files = ['students.json', 'recruiters.json', 'jobs.json', 'applications.json', 'logins.json']
    for file in files:
        filepath = os.path.join('data', file)
        if not os.path.exists(filepath):
            with open(filepath, 'w') as f:
                json.dump({}, f)

def generate_student_id():
    """Generate unique student ID (STU-XXXXXXX)"""
    timestamp = int(datetime.now().timestamp())
    unique_id = f"STU-{timestamp % 10000000:07d}"
    return unique_id

def generate_recruiter_id():
    """Generate unique recruiter ID (REC-XXXXXXX)"""
    timestamp = int(datetime.now().timestamp())
    unique_id = f"REC-{timestamp % 10000000:07d}"
    return unique_id

def hash_password(password):
    """Hash password using SHA-256"""
    import hashlib
    return hashlib.sha256(password.encode()).hexdigest()

def generate_session_token():
    """Generate unique session token"""
    return str(uuid.uuid4())

def verify_session(session_token):
    """Verify if session token is valid"""
    logins = load_json('logins.json')
    
    if session_token not in logins:
        return None
    
    session = logins[session_token]
    expires_at = datetime.fromisoformat(session['expires_at'])
    
    if datetime.now() > expires_at:
        # Session expired
        del logins[session_token]
        save_json('logins.json', logins)
        return None
    
    return session

def get_education_score(education):
    """Convert education level to numerical score"""
    education_scores = {
        'high_school': 1,
        'associate': 2,
        'bachelor': 3,
        'master': 4,
        'phd': 5,
        'diploma': 2,
        'vocational': 2
    }
    return education_scores.get(education.lower(), 1)