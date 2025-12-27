import re

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_phone(phone):
    """Validate phone number (basic validation)"""
    pattern = r'^\+?[0-9]{10,15}$'
    return re.match(pattern, phone) is not None

def sanitize_input(text):
    """Sanitize user input to prevent XSS"""
    if not text:
        return text
    # Remove potentially dangerous characters
    text = str(text)
    text = text.replace('<', '&lt;').replace('>', '&gt;')
    text = text.replace('"', '&quot;').replace("'", '&#x27;')
    text = text.replace('/', '&#x2F;')
    return text

def format_date(date_string):
    """Format ISO date string to readable format"""
    from datetime import datetime
    try:
        dt = datetime.fromisoformat(date_string)
        return dt.strftime('%Y-%m-%d %H:%M')
    except:
        return date_string

def calculate_experience_score(experience_years):
    """Calculate normalized experience score (0-10)"""
    if experience_years <= 0:
        return 0
    elif experience_years <= 2:
        return 3
    elif experience_years <= 5:
        return 6
    elif experience_years <= 10:
        return 8
    else:
        return 10

def calculate_skills_score(skills_list):
    """Calculate normalized skills score (0-10)"""
    skills_count = len(skills_list)
    if skills_count <= 2:
        return 2
    elif skills_count <= 5:
        return 5
    elif skills_count <= 8:
        return 7
    elif skills_count <= 12:
        return 9
    else:
        return 10