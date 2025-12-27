// Main JavaScript file for common functionality

// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Utility Functions
class Utils {
    static formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    static formatCurrency(amount) {
        if (!amount) return 'N/A';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    static truncateText(text, maxLength = 100) {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    static getStatusBadge(status) {
        const statusMap = {
            'pending': { class: 'pending', icon: 'clock', text: 'Pending' },
            'reviewing': { class: 'reviewing', icon: 'eye', text: 'Reviewing' },
            'shortlisted': { class: 'shortlisted', icon: 'list-check', text: 'Shortlisted' },
            'interview': { class: 'interview', icon: 'calendar', text: 'Interview' },
            'accepted': { class: 'accepted', icon: 'check-circle', text: 'Accepted' },
            'rejected': { class: 'rejected', icon: 'times-circle', text: 'Rejected' }
        };

        const statusInfo = statusMap[status.toLowerCase()] || statusMap.pending;
        return `
            <span class="status-badge ${statusInfo.class}">
                <i class="fas fa-${statusInfo.icon}"></i>
                ${statusInfo.text}
            </span>
        `;
    }

    static getAIScoreBadge(score) {
        let level = 'poor';
        if (score >= 80) level = 'excellent';
        else if (score >= 60) level = 'good';
        else if (score >= 40) level = 'fair';

        return `
            <span class="ai-score ${level}">
                <i class="fas fa-brain"></i>
                ${score}%
            </span>
        `;
    }

    static showToast(message, type = 'info') {
        // Remove existing toasts
        const existingToasts = document.querySelectorAll('.toast');
        existingToasts.forEach(toast => toast.remove());

        // Create toast
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add styles
        if (!document.querySelector('#toast-styles')) {
            const style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent = `
                .toast {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    padding: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    min-width: 300px;
                    max-width: 400px;
                    z-index: 10000;
                    animation: slideIn 0.3s ease;
                    border-left: 4px solid;
                }
                .toast-success { border-left-color: #10b981; }
                .toast-error { border-left-color: #ef4444; }
                .toast-info { border-left-color: #3b82f6; }
                .toast-warning { border-left-color: #f59e0b; }
                .toast-content {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex: 1;
                }
                .toast-close {
                    background: none;
                    border: none;
                    color: #6b7280;
                    cursor: pointer;
                    padding: 4px;
                }
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }

    static showLoading(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.innerHTML = `
                <div class="loading">
                    <div class="loading-spinner"></div>
                    <p>Loading...</p>
                </div>
            `;
        }
    }

    static hideLoading(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element && element.querySelector('.loading')) {
            element.querySelector('.loading').remove();
        }
    }
}

// API Service
class APIService {
    static async request(endpoint, options = {}) {
        const token = localStorage.getItem('session_token');
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token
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
            
            if (response.status === 401) {
                // Unauthorized - redirect to login
                localStorage.clear();
                window.location.href = '/';
                return null;
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            Utils.showToast(error.message || 'Network error', 'error');
            throw error;
        }
    }

    // Student endpoints
    static async studentRegister(data) {
        return this.request('/student/register', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async studentLogin(data) {
        return this.request('/student/login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async getJobs() {
        return this.request('/student/jobs');
    }

    static async applyForJob(jobId, coverLetter = '') {
        return this.request('/student/apply', {
            method: 'POST',
            body: JSON.stringify({ job_id: jobId, cover_letter: coverLetter })
        });
    }

    // Recruiter endpoints
    static async recruiterRegister(data) {
        return this.request('/recruiter/register', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async recruiterLogin(data) {
        return this.request('/recruiter/login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async postJob(data) {
        return this.request('/recruiter/post-job', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static async getJobApplications(jobId) {
        return this.request(`/recruiter/applications/${jobId}`);
    }

    static async updateApplicationStatus(applicationId, status, notes = '') {
        return this.request('/recruiter/update-status', {
            method: 'PUT',
            body: JSON.stringify({
                application_id: applicationId,
                status: status,
                notes: notes
            })
        });
    }

    // Common endpoints
    static async getUserProfile() {
        return this.request('/user/profile');
    }

    static async logout() {
        try {
            await this.request('/logout', { method: 'POST' });
        } catch (error) {
            // Continue even if logout fails
        }
        localStorage.clear();
        window.location.href = '/';
    }
}

// Form Validation
class FormValidator {
    static validateEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    static validatePhone(phone) {
        const regex = /^\+?[\d\s\-\(\)]{10,}$/;
        return regex.test(phone);
    }

    static validatePassword(password) {
        if (password.length < 8) {
            return { valid: false, message: 'Password must be at least 8 characters long' };
        }
        if (!/[A-Z]/.test(password)) {
            return { valid: false, message: 'Password must contain at least one uppercase letter' };
        }
        if (!/[a-z]/.test(password)) {
            return { valid: false, message: 'Password must contain at least one lowercase letter' };
        }
        if (!/\d/.test(password)) {
            return { valid: false, message: 'Password must contain at least one digit' };
        }
        return { valid: true, message: 'Password is strong' };
    }

    static validateRequired(fields) {
        const errors = [];
        fields.forEach(field => {
            if (!field.value || field.value.trim() === '') {
                errors.push(`${field.name} is required`);
            }
        });
        return errors;
    }

    static showFieldError(field, message) {
        const formGroup = field.closest('.form-group');
        if (!formGroup) return;

        // Remove existing error
        const existingError = formGroup.querySelector('.error-message');
        if (existingError) existingError.remove();

        // Add error message
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.style.color = '#ef4444';
        errorElement.style.fontSize = '0.875rem';
        errorElement.style.marginTop = '0.25rem';
        errorElement.textContent = message;

        formGroup.appendChild(errorElement);
        field.style.borderColor = '#ef4444';
    }

    static clearFieldError(field) {
        const formGroup = field.closest('.form-group');
        if (!formGroup) return;

        const existingError = formGroup.querySelector('.error-message');
        if (existingError) existingError.remove();

        field.style.borderColor = '#e5e7eb';
    }
}

// Modal Management
class ModalManager {
    static openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    }

    static closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    static closeAllModals() {
        const modals = document.querySelectorAll('.modal-overlay');
        modals.forEach(modal => {
            modal.style.display = 'none';
        });
        document.body.style.overflow = 'auto';
    }

    static setupModalCloseListeners() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) {
                ModalManager.closeAllModals();
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                ModalManager.closeAllModals();
            }
        });
    }
}

// Dashboard Navigation
class DashboardNavigation {
    static init() {
        // Set active nav item based on current page
        const currentPage = window.location.pathname.split('/').pop();
        const navLinks = document.querySelectorAll('.sidebar-nav a');
        
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href && href.includes(currentPage)) {
                link.classList.add('active');
            }
            
            link.addEventListener('click', (e) => {
                if (!link.getAttribute('href').startsWith('#')) {
                    e.preventDefault();
                    this.navigate(link.getAttribute('href'));
                }
            });
        });

        // Setup mobile menu toggle
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        const sidebar = document.querySelector('.sidebar');
        
        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('active');
            });
        }
    }

    static navigate(url) {
        Utils.showLoading('.main-content');
        setTimeout(() => {
            window.location.href = url;
        }, 100);
    }

    static updateUserInfo() {
        const userName = localStorage.getItem('user_name') || localStorage.getItem('company_name');
        const userType = localStorage.getItem('user_type');
        
        // Update user name display
        const nameElements = document.querySelectorAll('#userNameDisplay, #welcomeName');
        nameElements.forEach(el => {
            if (el && userName) el.textContent = userName;
        });

        // Update user type display
        const typeElement = document.querySelector('#userTypeDisplay');
        if (typeElement && userType) {
            typeElement.textContent = userType.charAt(0).toUpperCase() + userType.slice(1);
        }

        // Update avatar
        const avatarElement = document.querySelector('.user-avatar');
        if (avatarElement && userName) {
            const initials = userName.split(' ').map(n => n[0]).join('').toUpperCase();
            avatarElement.textContent = initials;
        }
    }
}

// Data Visualization
class DataVisualizer {
    static createBarChart(canvasId, data, options = {}) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        };

        return new Chart(ctx, {
            type: 'bar',
            data: data,
            options: { ...defaultOptions, ...options }
        });
    }

    static createLineChart(canvasId, data, options = {}) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        };

        return new Chart(ctx, {
            type: 'line',
            data: data,
            options: { ...defaultOptions, ...options }
        });
    }

    static createPieChart(canvasId, data, options = {}) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'right'
                }
            }
        };

        return new Chart(ctx, {
            type: 'pie',
            data: data,
            options: { ...defaultOptions, ...options }
        });
    }

    static createDoughnutChart(canvasId, data, options = {}) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return null;

        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'right'
                }
            },
            cutout: '70%'
        };

        return new Chart(ctx, {
            type: 'doughnut',
            data: data,
            options: { ...defaultOptions, ...options }
        });
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Initialize modal close listeners
    ModalManager.setupModalCloseListeners();

    // Initialize dashboard navigation if on dashboard page
    if (window.location.pathname.includes('dashboard')) {
        DashboardNavigation.init();
        DashboardNavigation.updateUserInfo();

        // Check authentication
        const token = localStorage.getItem('session_token');
        if (!token) {
            window.location.href = '/';
        }
    }

    // Add loading state to all form submissions
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            const submitBtn = this.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
                submitBtn.disabled = true;
            }
        });
    });

    // Add smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Add particles effect
function createParticles() {
    const particlesContainer = document.querySelector('.particles');
    if (!particlesContainer) return;
    
    const particleCount = 30;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random position
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        
        // Random size
        const size = Math.random() * 3 + 1;
        
        // Random animation
        const duration = Math.random() * 10 + 5;
        const delay = Math.random() * 5;
        
        particle.style.left = `${x}%`;
        particle.style.top = `${y}%`;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.animation = `float ${duration}s ease-in-out ${delay}s infinite`;
        
        particlesContainer.appendChild(particle);
    }
}

// Initialize particles on load
document.addEventListener('DOMContentLoaded', function() {
    createParticles();
    
    // Add scroll progress bar
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    document.body.appendChild(progressBar);
    
    window.addEventListener('scroll', function() {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        progressBar.style.width = scrolled + "%";
    });
    
    // Add animation classes on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-fade-up');
            }
        });
    }, observerOptions);
    
    // Observe elements
    document.querySelectorAll('.feature-card, .step, .card').forEach(el => {
        observer.observe(el);
    });
});

// Export for use in other files
window.Utils = Utils;
window.APIService = APIService;
window.FormValidator = FormValidator;
window.ModalManager = ModalManager;
window.DashboardNavigation = DashboardNavigation;
window.DataVisualizer = DataVisualizer;