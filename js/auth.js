const API_BASE_URL = 'http://localhost:5000/api';

// Student Registration
async function studentRegister() {
    const studentData = {
        name: document.getElementById('studentName').value,
        email: document.getElementById('studentEmail').value,
        password: document.getElementById('studentPasswordReg').value,
        phone: document.getElementById('studentPhone').value,
        education: document.getElementById('studentEducation').value,
        skills: document.getElementById('studentSkills').value,
        experience: parseInt(document.getElementById('studentExperience').value)
    };

    try {
        const response = await fetch(`${API_BASE_URL}/student/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(studentData)
        });

        const data = await response.json();
        
        if (data.success) {
            alert(`Registration Successful! Your Student ID is: ${data.student_id}\nPlease save this ID for login.`);
            closeModal();
            // Auto-fill login form
            document.getElementById('studentId').value = data.student_id;
            showAuthModal();
            showTab('student');
        } else {
            alert(`Registration Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed. Please try again.');
    }
}

// Student Login
async function studentLogin() {
    const studentId = document.getElementById('studentId').value;
    const password = document.getElementById('studentPassword').value;

    if (!studentId || !password) {
        alert('Please enter both Student ID and Password');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/student/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ student_id: studentId, password: password })
        });

        const data = await response.json();
        
        if (data.success) {
            // Store session token and user info
            localStorage.setItem('session_token', data.session_token);
            localStorage.setItem('user_id', data.student_id);
            localStorage.setItem('user_type', 'student');
            localStorage.setItem('user_name', data.name);
            
            alert('Login Successful! Redirecting to dashboard...');
            window.location.href = 'pages/student/dashboard.html';
        } else {
            alert(`Login Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again.');
    }
}

// Recruiter Registration
async function recruiterRegister() {
    const recruiterData = {
        company_name: document.getElementById('companyName').value,
        email: document.getElementById('recruiterEmail').value,
        password: document.getElementById('recruiterPasswordReg').value,
        contact_person: document.getElementById('contactPerson').value,
        phone: document.getElementById('recruiterPhone').value,
        industry: document.getElementById('industry').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/recruiter/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(recruiterData)
        });

        const data = await response.json();
        
        if (data.success) {
            alert(`Registration Successful! Your Recruiter ID is: ${data.recruiter_id}\nPlease save this ID for login.`);
            closeModal();
            // Auto-fill login form
            document.getElementById('recruiterId').value = data.recruiter_id;
            showAuthModal();
            showTab('recruiter');
        } else {
            alert(`Registration Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed. Please try again.');
    }
}

// Recruiter Login
async function recruiterLogin() {
    const recruiterId = document.getElementById('recruiterId').value;
    const password = document.getElementById('recruiterPassword').value;

    if (!recruiterId || !password) {
        alert('Please enter both Recruiter ID and Password');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/recruiter/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ recruiter_id: recruiterId, password: password })
        });

        const data = await response.json();
        
        if (data.success) {
            // Store session token and user info
            localStorage.setItem('session_token', data.session_token);
            localStorage.setItem('user_id', data.recruiter_id);
            localStorage.setItem('user_type', 'recruiter');
            localStorage.setItem('company_name', data.company_name);
            
            alert('Login Successful! Redirecting to dashboard...');
            window.location.href = 'pages/recruiter/dashboard.html';
        } else {
            alert(`Login Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again.');
    }
}

// Logout function
async function logout() {
    const sessionToken = localStorage.getItem('session_token');
    
    if (sessionToken) {
        try {
            await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': sessionToken
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
    }
    
    // Clear localStorage
    localStorage.clear();
    
    // Redirect to home
    window.location.href = '/';
}

// Check authentication on dashboard pages
function checkAuth() {
    const sessionToken = localStorage.getItem('session_token');
    const userType = localStorage.getItem('user_type');
    const currentPage = window.location.pathname;
    
    if (!sessionToken) {
        window.location.href = '/';
        return false;
    }
    
    // Check if user is accessing the correct dashboard
    if (currentPage.includes('student') && userType !== 'student') {
        window.location.href = '/';
        return false;
    }
    
    if (currentPage.includes('recruiter') && userType !== 'recruiter') {
        window.location.href = '/';
        return false;
    }
    
    return true;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Get AI score badge class
function getAIScoreClass(score) {
    if (score >= 80) return 'ai-score high';
    if (score >= 60) return 'ai-score medium';
    return 'ai-score low';
}

// Get status badge class
function getStatusClass(status) {
    switch(status.toLowerCase()) {
        case 'approved':
        case 'accepted':
            return 'status-badge status-approved';
        case 'rejected':
            return 'status-badge status-rejected';
        default:
            return 'status-badge status-pending';
    }
}

// Show loading spinner
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
    }
}

// API call helper
async function apiCall(endpoint, options = {}) {
    const sessionToken = localStorage.getItem('session_token');
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': sessionToken
        }
    };
    
    const mergedOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, mergedOptions);
        return await response.json();
    } catch (error) {
        console.error('API call error:', error);
        return { success: false, message: 'Network error' };
    }
}