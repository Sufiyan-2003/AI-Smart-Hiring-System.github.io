from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import json
from datetime import datetime
from models import *
from utils import *
from ml_model import predict_candidate_score
import hashlib

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Create data directory if it doesn't exist
os.makedirs('data', exist_ok=True)

# Initialize JSON files
init_json_files()

# Serve frontend files
@app.route('/')
def serve_frontend():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('../frontend', path)

# ========== STUDENT ENDPOINTS ==========

@app.route('/api/student/register', methods=['POST'])
def student_register():
    try:
        data = request.json
        required_fields = ['name', 'email', 'password', 'phone', 'education', 'skills', 'experience']
        
        if not all(field in data for field in required_fields):
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        # Generate student ID
        student_id = generate_student_id()
        
        # Hash password
        hashed_password = hash_password(data['password'])
        
        student_data = {
            'student_id': student_id,
            'name': data['name'],
            'email': data['email'],
            'password': hashed_password,
            'phone': data['phone'],
            'education': data['education'],
            'skills': data['skills'].split(','),
            'experience': int(data['experience']),
            'registration_date': datetime.now().isoformat()
        }
        
        # Save to students.json
        students = load_json('students.json')
        students[student_id] = student_data
        save_json('students.json', students)
        
        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'student_id': student_id
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/student/login', methods=['POST'])
def student_login():
    try:
        data = request.json
        student_id = data.get('student_id')
        password = data.get('password')
        
        if not student_id or not password:
            return jsonify({'success': False, 'message': 'Missing credentials'}), 400
        
        students = load_json('students.json')
        
        if student_id not in students:
            return jsonify({'success': False, 'message': 'Invalid student ID'}), 401
        
        student = students[student_id]
        hashed_input = hash_password(password)
        
        if student['password'] != hashed_input:
            return jsonify({'success': False, 'message': 'Invalid password'}), 401
        
        # Generate session token
        session_token = generate_session_token()
        
        # Store login session
        logins = load_json('logins.json')
        logins[session_token] = {
            'user_id': student_id,
            'user_type': 'student',
            'login_time': datetime.now().isoformat(),
            'expires_at': (datetime.now() + timedelta(hours=24)).isoformat()
        }
        save_json('logins.json', logins)
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'session_token': session_token,
            'student_id': student_id,
            'name': student['name']
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/student/jobs', methods=['GET'])
def get_all_jobs():
    try:
        jobs = load_json('jobs.json')
        # Filter only active jobs
        active_jobs = {job_id: job for job_id, job in jobs.items() if job.get('status') == 'active'}
        return jsonify({'success': True, 'jobs': active_jobs}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/student/apply', methods=['POST'])
def apply_for_job():
    try:
        data = request.json
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Verify session
        user_info = verify_session(session_token)
        if not user_info or user_info['user_type'] != 'student':
            return jsonify({'success': False, 'message': 'Invalid session'}), 401
        
        student_id = user_info['user_id']
        job_id = data.get('job_id')
        cover_letter = data.get('cover_letter', '')
        
        if not job_id:
            return jsonify({'success': False, 'message': 'Job ID required'}), 400
        
        # Load jobs and students
        jobs = load_json('jobs.json')
        students = load_json('students.json')
        
        if job_id not in jobs:
            return jsonify({'success': False, 'message': 'Job not found'}), 404
        
        if student_id not in students:
            return jsonify({'success': False, 'message': 'Student not found'}), 404
        
        # Create application
        application_id = f"APP-{int(datetime.now().timestamp())}"
        
        # Get student data for AI prediction
        student = students[student_id]
        
        # Predict suitability score using ML model
        ai_score = predict_candidate_score(
            experience=student['experience'],
            skills=len(student['skills']),
            education_level=get_education_score(student['education'])
        )
        
        application = {
            'application_id': application_id,
            'student_id': student_id,
            'job_id': job_id,
            'student_name': student['name'],
            'student_email': student['email'],
            'cover_letter': cover_letter,
            'applied_date': datetime.now().isoformat(),
            'status': 'pending',
            'ai_score': round(ai_score, 2),
            'recruiter_notes': '',
            'assessment_score': 0
        }
        
        # Save application
        applications = load_json('applications.json')
        applications[application_id] = application
        save_json('applications.json', applications)
        
        return jsonify({
            'success': True,
            'message': 'Application submitted successfully',
            'application_id': application_id,
            'ai_score': application['ai_score']
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ========== RECRUITER ENDPOINTS ==========

@app.route('/api/recruiter/register', methods=['POST'])
def recruiter_register():
    try:
        data = request.json
        required_fields = ['company_name', 'email', 'password', 'contact_person', 'phone', 'industry']
        
        if not all(field in data for field in required_fields):
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        # Generate recruiter ID
        recruiter_id = generate_recruiter_id()
        
        # Hash password
        hashed_password = hash_password(data['password'])
        
        recruiter_data = {
            'recruiter_id': recruiter_id,
            'company_name': data['company_name'],
            'email': data['email'],
            'password': hashed_password,
            'contact_person': data['contact_person'],
            'phone': data['phone'],
            'industry': data['industry'],
            'registration_date': datetime.now().isoformat()
        }
        
        # Save to recruiters.json
        recruiters = load_json('recruiters.json')
        recruiters[recruiter_id] = recruiter_data
        save_json('recruiters.json', recruiters)
        
        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'recruiter_id': recruiter_id
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recruiter/login', methods=['POST'])
def recruiter_login():
    try:
        data = request.json
        recruiter_id = data.get('recruiter_id')
        password = data.get('password')
        
        if not recruiter_id or not password:
            return jsonify({'success': False, 'message': 'Missing credentials'}), 400
        
        recruiters = load_json('recruiters.json')
        
        if recruiter_id not in recruiters:
            return jsonify({'success': False, 'message': 'Invalid recruiter ID'}), 401
        
        recruiter = recruiters[recruiter_id]
        hashed_input = hash_password(password)
        
        if recruiter['password'] != hashed_input:
            return jsonify({'success': False, 'message': 'Invalid password'}), 401
        
        # Generate session token
        session_token = generate_session_token()
        
        # Store login session
        logins = load_json('logins.json')
        logins[session_token] = {
            'user_id': recruiter_id,
            'user_type': 'recruiter',
            'login_time': datetime.now().isoformat(),
            'expires_at': (datetime.now() + timedelta(hours=24)).isoformat()
        }
        save_json('logins.json', logins)
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'session_token': session_token,
            'recruiter_id': recruiter_id,
            'company_name': recruiter['company_name']
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recruiter/post-job', methods=['POST'])
def post_job():
    try:
        data = request.json
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Verify session
        user_info = verify_session(session_token)
        if not user_info or user_info['user_type'] != 'recruiter':
            return jsonify({'success': False, 'message': 'Invalid session'}), 401
        
        required_fields = ['title', 'description', 'requirements', 'location', 'salary_range', 'job_type']
        
        if not all(field in data for field in required_fields):
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        recruiter_id = user_info['user_id']
        recruiters = load_json('recruiters.json')
        
        if recruiter_id not in recruiters:
            return jsonify({'success': False, 'message': 'Recruiter not found'}), 404
        
        # Generate job ID
        job_id = f"JOB-{int(datetime.now().timestamp())}"
        
        job_data = {
            'job_id': job_id,
            'recruiter_id': recruiter_id,
            'company_name': recruiters[recruiter_id]['company_name'],
            'title': data['title'],
            'description': data['description'],
            'requirements': data['requirements'].split(','),
            'location': data['location'],
            'salary_range': data['salary_range'],
            'job_type': data['job_type'],
            'posted_date': datetime.now().isoformat(),
            'status': 'active',
            'applications': []
        }
        
        # Save job
        jobs = load_json('jobs.json')
        jobs[job_id] = job_data
        save_json('jobs.json', jobs)
        
        return jsonify({
            'success': True,
            'message': 'Job posted successfully',
            'job_id': job_id
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recruiter/applications/<job_id>', methods=['GET'])
def get_job_applications(job_id):
    try:
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Verify session
        user_info = verify_session(session_token)
        if not user_info or user_info['user_type'] != 'recruiter':
            return jsonify({'success': False, 'message': 'Invalid session'}), 401
        
        # Load applications
        applications = load_json('applications.json')
        job_applications = [app for app in applications.values() if app['job_id'] == job_id]
        
        # Sort by AI score (highest first)
        job_applications.sort(key=lambda x: x['ai_score'], reverse=True)
        
        return jsonify({
            'success': True,
            'applications': job_applications
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recruiter/update-status', methods=['PUT'])
def update_application_status():
    try:
        data = request.json
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Verify session
        user_info = verify_session(session_token)
        if not user_info or user_info['user_type'] != 'recruiter':
            return jsonify({'success': False, 'message': 'Invalid session'}), 401
        
        application_id = data.get('application_id')
        status = data.get('status')
        notes = data.get('notes', '')
        
        if not application_id or not status:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        # Load applications
        applications = load_json('applications.json')
        
        if application_id not in applications:
            return jsonify({'success': False, 'message': 'Application not found'}), 404
        
        # Update application
        applications[application_id]['status'] = status
        applications[application_id]['recruiter_notes'] = notes
        applications[application_id]['updated_date'] = datetime.now().isoformat()
        
        save_json('applications.json', applications)
        
        return jsonify({
            'success': True,
            'message': 'Application status updated successfully'
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ========== COMMON ENDPOINTS ==========

@app.route('/api/user/profile', methods=['GET'])
def get_user_profile():
    try:
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Verify session
        user_info = verify_session(session_token)
        if not user_info:
            return jsonify({'success': False, 'message': 'Invalid session'}), 401
        
        user_type = user_info['user_type']
        user_id = user_info['user_id']
        
        if user_type == 'student':
            students = load_json('students.json')
            if user_id in students:
                student = students[user_id].copy()
                # Remove password for security
                student.pop('password', None)
                
                # Get applications for this student
                applications = load_json('applications.json')
                student_applications = [app for app in applications.values() if app['student_id'] == user_id]
                
                return jsonify({
                    'success': True,
                    'user_type': 'student',
                    'profile': student,
                    'applications': student_applications
                }), 200
        
        elif user_type == 'recruiter':
            recruiters = load_json('recruiters.json')
            if user_id in recruiters:
                recruiter = recruiters[user_id].copy()
                # Remove password for security
                recruiter.pop('password', None)
                
                # Get jobs posted by this recruiter
                jobs = load_json('jobs.json')
                recruiter_jobs = [job for job in jobs.values() if job['recruiter_id'] == user_id]
                
                return jsonify({
                    'success': True,
                    'user_type': 'recruiter',
                    'profile': recruiter,
                    'jobs': recruiter_jobs
                }), 200
        
        return jsonify({'success': False, 'message': 'User not found'}), 404
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/logout', methods=['POST'])
def logout():
    try:
        session_token = request.headers.get('Authorization')
        
        if not session_token:
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        # Remove session from logins
        logins = load_json('logins.json')
        if session_token in logins:
            del logins[session_token]
            save_json('logins.json', logins)
        
        return jsonify({'success': True, 'message': 'Logout successful'}), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)