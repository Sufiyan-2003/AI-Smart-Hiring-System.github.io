// Dashboard specific JavaScript functionality

class DashboardManager {
    static init() {
        // Check authentication
        this.checkAuth();
        
        // Load user profile
        this.loadUserProfile();
        
        // Initialize dashboard based on user type
        const userType = localStorage.getItem('user_type');
        if (userType === 'student') {
            this.initStudentDashboard();
        } else if (userType === 'recruiter') {
            this.initRecruiterDashboard();
        }
        
        // Setup event listeners
        this.setupEventListeners();
    }
    
    static checkAuth() {
        const token = localStorage.getItem('session_token');
        const userType = localStorage.getItem('user_type');
        const currentPage = window.location.pathname;
        
        if (!token) {
            window.location.href = '/';
            return;
        }
        
        // Verify user type matches dashboard
        if (currentPage.includes('student') && userType !== 'student') {
            window.location.href = '/';
            return;
        }
        
        if (currentPage.includes('recruiter') && userType !== 'recruiter') {
            window.location.href = '/';
            return;
        }
    }
    
    static async loadUserProfile() {
        try {
            const data = await APIService.getUserProfile();
            if (data.success) {
                this.displayUserInfo(data);
                this.updateDashboardStats(data);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }
    
    static displayUserInfo(data) {
        // Update welcome message
        const welcomeName = document.getElementById('welcomeName');
        const userName = data.profile.name || data.profile.company_name;
        if (welcomeName && userName) {
            welcomeName.textContent = userName;
        }
        
        // Update user ID display
        const userIdDisplay = document.getElementById('userIdDisplay');
        if (userIdDisplay) {
            const userId = data.profile.student_id || data.profile.recruiter_id;
            userIdDisplay.textContent = userId;
        }
        
        // Update user info in top bar
        const userInfoElement = document.querySelector('.user-info .user-details h3');
        if (userInfoElement && userName) {
            userInfoElement.textContent = userName;
        }
        
        // Update avatar
        const avatarElement = document.querySelector('.user-avatar');
        if (avatarElement && userName) {
            const initials = userName.split(' ').map(n => n[0]).join('').toUpperCase();
            avatarElement.textContent = initials;
        }
    }
    
    static updateDashboardStats(data) {
        const userType = localStorage.getItem('user_type');
        
        if (userType === 'student') {
            this.updateStudentStats(data);
        } else if (userType === 'recruiter') {
            this.updateRecruiterStats(data);
        }
    }
    
    static updateStudentStats(data) {
        const statsContainer = document.getElementById('statsContainer');
        if (!statsContainer) return;
        
        const applications = data.applications || [];
        const pendingApps = applications.filter(app => app.status === 'pending').length;
        const acceptedApps = applications.filter(app => app.status === 'accepted').length;
        const interviewApps = applications.filter(app => app.status === 'interview').length;
        
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon applications">
                        <i class="fas fa-file-alt"></i>
                    </div>
                </div>
                <div class="stat-value">${applications.length}</div>
                <div class="stat-label">Total Applications</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon pending">
                        <i class="fas fa-clock"></i>
                    </div>
                </div>
                <div class="stat-value">${pendingApps}</div>
                <div class="stat-label">Pending Review</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon interview">
                        <i class="fas fa-calendar"></i>
                    </div>
                </div>
                <div class="stat-value">${interviewApps}</div>
                <div class="stat-label">Interview Calls</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon accepted">
                        <i class="fas fa-check-circle"></i>
                    </div>
                </div>
                <div class="stat-value">${acceptedApps}</div>
                <div class="stat-label">Accepted Offers</div>
            </div>
        `;
    }
    
    static updateRecruiterStats(data) {
        const statsContainer = document.getElementById('statsContainer');
        if (!statsContainer) return;
        
        const jobs = data.jobs || [];
        const totalJobs = jobs.length;
        const activeJobs = jobs.filter(job => job.status === 'active').length;
        
        // Calculate total applications
        let totalApplications = 0;
        jobs.forEach(job => {
            totalApplications += job.applications_received || 0;
        });
        
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon jobs">
                        <i class="fas fa-briefcase"></i>
                    </div>
                </div>
                <div class="stat-value">${totalJobs}</div>
                <div class="stat-label">Total Jobs Posted</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon active">
                        <i class="fas fa-play-circle"></i>
                    </div>
                </div>
                <div class="stat-value">${activeJobs}</div>
                <div class="stat-label">Active Jobs</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon applications">
                        <i class="fas fa-users"></i>
                    </div>
                </div>
                <div class="stat-value">${totalApplications}</div>
                <div class="stat-label">Total Applications</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div class="stat-icon ai">
                        <i class="fas fa-brain"></i>
                    </div>
                </div>
                <div class="stat-value">${jobs.length > 0 ? Math.round(totalApplications / jobs.length) : 0}</div>
                <div class="stat-label">Avg. per Job</div>
            </div>
        `;
    }
    
    static initStudentDashboard() {
        // Load recent applications
        this.loadRecentApplications();
        
        // Load recommended jobs
        this.loadRecommendedJobs();
        
        // Load application statistics chart
        this.loadApplicationChart();
    }
    
    static initRecruiterDashboard() {
        // Load recent applications
        this.loadRecentJobApplications();
        
        // Load job statistics
        this.loadJobStatistics();
        
        // Load performance chart
        this.loadPerformanceChart();
    }
    
    static async loadRecentApplications() {
        const container = document.getElementById('recentApplications');
        if (!container) return;
        
        Utils.showLoading(container);
        
        try {
            const data = await APIService.getUserProfile();
            if (data.success && data.applications) {
                const applications = data.applications.slice(0, 5); // Get 5 most recent
                
                if (applications.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <i class="fas fa-file-alt"></i>
                            <h3>No Applications Yet</h3>
                            <p>Browse jobs and apply to see your applications here.</p>
                            <button class="btn-primary" onclick="window.location.href='jobs.html'">
                                Browse Jobs
                            </button>
                        </div>
                    `;
                    return;
                }
                
                container.innerHTML = `
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Job Title</th>
                                <th>Company</th>
                                <th>Applied Date</th>
                                <th>AI Score</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${applications.map(app => `
                                <tr>
                                    <td>${app.job_title || 'N/A'}</td>
                                    <td>${app.company_name || 'N/A'}</td>
                                    <td>${Utils.formatDate(app.applied_date)}</td>
                                    <td>${Utils.getAIScoreBadge(app.ai_score || 0)}</td>
                                    <td>${Utils.getStatusBadge(app.status)}</td>
                                    <td>
                                        <div class="action-buttons">
                                            <button class="btn-icon view" onclick="DashboardManager.viewApplication('${app.application_id}')">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;
            }
        } catch (error) {
            console.error('Error loading applications:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Applications</h3>
                    <p>Please try again later.</p>
                </div>
            `;
        }
    }
    
    static async loadRecommendedJobs() {
        const container = document.getElementById('recommendedJobs');
        if (!container) return;
        
        Utils.showLoading(container);
        
        try {
            const data = await APIService.getJobs();
            if (data.success && data.jobs) {
                const jobs = Object.values(data.jobs).slice(0, 3); // Get 3 jobs
                
                if (jobs.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <i class="fas fa-briefcase"></i>
                            <h3>No Jobs Available</h3>
                            <p>Check back later for new job opportunities.</p>
                        </div>
                    `;
                    return;
                }
                
                container.innerHTML = jobs.map(job => `
                    <div class="job-card fade-in">
                        <div class="job-header">
                            <h3 class="job-title">${job.title}</h3>
                            <div class="job-company">${job.company_name}</div>
                            <div class="job-meta">
                                <span><i class="fas fa-map-marker-alt"></i> ${job.location}</span>
                                <span><i class="fas fa-money-bill-wave"></i> ${job.salary_range}</span>
                                <span><i class="fas fa-clock"></i> ${job.job_type}</span>
                            </div>
                        </div>
                        <div class="job-body">
                            <p class="job-description">${Utils.truncateText(job.description, 150)}</p>
                            <div class="job-skills">
                                ${(job.requirements || []).slice(0, 5).map(skill => `
                                    <span class="skill-tag">${skill}</span>
                                `).join('')}
                            </div>
                        </div>
                        <div class="job-footer">
                            <span>${Utils.formatDate(job.posted_date)}</span>
                            <button class="btn-primary" onclick="DashboardManager.viewJob('${job.job_id}')">
                                View Details
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error('Error loading jobs:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Jobs</h3>
                    <p>Please try again later.</p>
                </div>
            `;
        }
    }
    
    static async loadRecentJobApplications() {
        const container = document.getElementById('recentApplications');
        if (!container) return;
        
        Utils.showLoading(container);
        
        try {
            const data = await APIService.getUserProfile();
            if (data.success && data.jobs) {
                // Get applications for all jobs
                let allApplications = [];
                for (const job of data.jobs) {
                    try {
                        const appData = await APIService.getJobApplications(job.job_id);
                        if (appData.success && appData.applications) {
                            const jobApps = appData.applications.map(app => ({
                                ...app,
                                job_title: job.title
                            }));
                            allApplications.push(...jobApps);
                        }
                    } catch (error) {
                        console.error(`Error loading applications for job ${job.job_id}:`, error);
                    }
                }
                
                // Sort by date and take first 5
                allApplications.sort((a, b) => 
                    new Date(b.applied_date) - new Date(a.applied_date)
                );
                const recentApps = allApplications.slice(0, 5);
                
                if (recentApps.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <i class="fas fa-users"></i>
                            <h3>No Applications Yet</h3>
                            <p>Applications will appear here once candidates apply to your jobs.</p>
                        </div>
                    `;
                    return;
                }
                
                container.innerHTML = `
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Job Title</th>
                                <th>Applied Date</th>
                                <th>AI Score</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${recentApps.map(app => `
                                <tr>
                                    <td>${app.student_name}</td>
                                    <td>${app.job_title}</td>
                                    <td>${Utils.formatDate(app.applied_date)}</td>
                                    <td>${Utils.getAIScoreBadge(app.ai_score || 0)}</td>
                                    <td>${Utils.getStatusBadge(app.status)}</td>
                                    <td>
                                        <div class="action-buttons">
                                            <button class="btn-icon view" onclick="DashboardManager.viewCandidate('${app.application_id}')">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                            <button class="btn-icon approve" onclick="DashboardManager.updateApplicationStatus('${app.application_id}', 'accepted')">
                                                <i class="fas fa-check"></i>
                                            </button>
                                            <button class="btn-icon reject" onclick="DashboardManager.updateApplicationStatus('${app.application_id}', 'rejected')">
                                                <i class="fas fa-times"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;
            }
        } catch (error) {
            console.error('Error loading applications:', error);
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Applications</h3>
                    <p>Please try again later.</p>
                </div>
            `;
        }
    }
    
    static loadApplicationChart() {
        const canvas = document.getElementById('applicationChart');
        if (!canvas) return;
        
        // Sample data - in real app, this would come from API
        const data = {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Applications Submitted',
                data: [12, 19, 8, 15, 22, 18],
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 2,
                borderRadius: 8
            }]
        };
        
        DataVisualizer.createBarChart('applicationChart', data);
    }
    
    static loadJobStatistics() {
        const container = document.getElementById('jobStatistics');
        if (!container) return;
        
        // In real app, this would come from API
        const stats = {
            active: 8,
            closed: 12,
            draft: 3,
            total: 23
        };
        
        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${stats.active}</div>
                    <div class="stat-label">Active Jobs</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.closed}</div>
                    <div class="stat-label">Closed Jobs</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.draft}</div>
                    <div class="stat-label">Draft Jobs</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.total}</div>
                    <div class="stat-label">Total Jobs</div>
                </div>
            </div>
        `;
    }
    
    static loadPerformanceChart() {
        const canvas = document.getElementById('performanceChart');
        if (!canvas) return;
        
        // Sample data - in real app, this would come from API
        const data = {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Applications Received',
                data: [45, 52, 48, 61, 55, 68],
                borderColor: 'rgb(139, 92, 246)',
                backgroundColor: 'rgba(139, 92, 246, 0.1)',
                fill: true,
                tension: 0.4
            }]
        };
        
        DataVisualizer.createLineChart('performanceChart', data);
    }
    
    static async viewJob(jobId) {
        // In a real app, this would navigate to job details page
        // For now, show a modal with job details
        try {
            const jobs = await APIService.getJobs();
            if (jobs.success && jobs.jobs && jobs.jobs[jobId]) {
                const job = jobs.jobs[jobId];
                this.showJobModal(job);
            }
        } catch (error) {
            console.error('Error loading job details:', error);
        }
    }
    
    static showJobModal(job) {
        const modalContent = `
            <div class="modal-header">
                <h2>${job.title}</h2>
                <button class="modal-close" onclick="ModalManager.closeAllModals()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="job-details">
                    <div class="detail-row">
                        <strong>Company:</strong> ${job.company_name}
                    </div>
                    <div class="detail-row">
                        <strong>Location:</strong> ${job.location}
                    </div>
                    <div class="detail-row">
                        <strong>Salary:</strong> ${job.salary_range}
                    </div>
                    <div class="detail-row">
                        <strong>Job Type:</strong> ${job.job_type}
                    </div>
                    <div class="detail-row">
                        <strong>Experience Required:</strong> ${job.experience_required}
                    </div>
                    <div class="detail-row">
                        <strong>Education Required:</strong> ${job.education_required}
                    </div>
                    
                    <h3>Job Description</h3>
                    <p>${job.description}</p>
                    
                    <h3>Requirements</h3>
                    <ul>
                        ${(job.requirements || []).map(req => `<li>${req}</li>`).join('')}
                    </ul>
                    
                    <h3>Required Skills</h3>
                    <div class="job-skills">
                        ${(job.skills_required || []).map(skill => `
                            <span class="skill-tag">${skill}</span>
                        `).join('')}
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn-secondary" onclick="ModalManager.closeAllModals()">
                    Close
                </button>
                <button class="btn-primary" onclick="DashboardManager.applyForJob('${job.job_id}')">
                    Apply Now
                </button>
            </div>
        `;
        
        this.showModal('Job Details', modalContent);
    }
    
    static async applyForJob(jobId) {
        try {
            const result = await APIService.applyForJob(jobId);
            if (result.success) {
                ModalManager.closeAllModals();
                Utils.showToast('Application submitted successfully!', 'success');
                // Refresh dashboard data
                this.loadRecentApplications();
                this.updateDashboardStats(await APIService.getUserProfile());
            }
        } catch (error) {
            console.error('Error applying for job:', error);
        }
    }
    
    static async updateApplicationStatus(applicationId, status) {
        const notes = prompt(`Enter notes for ${status} status:`);
        if (notes === null) return; // User cancelled
        
        try {
            const result = await APIService.updateApplicationStatus(applicationId, status, notes);
            if (result.success) {
                Utils.showToast(`Application ${status} successfully!`, 'success');
                // Refresh applications list
                this.loadRecentJobApplications();
            }
        } catch (error) {
            console.error('Error updating application status:', error);
        }
    }
    
    static showModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.display = 'flex';
        
        modal.innerHTML = `
            <div class="modal-content">
                ${content}
            </div>
        `;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        // Add click outside to close
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = 'auto';
            }
        });
    }
    
    static setupEventListeners() {
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await APIService.logout();
            });
        }
        
        // Profile link
        const profileLink = document.querySelector('a[href="#profile"]');
        if (profileLink) {
            profileLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showProfileModal();
            });
        }
        
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });
        }
        
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                this.handleFilter(filter);
            });
        });
    }
    
    static async showProfileModal() {
        try {
            const data = await APIService.getUserProfile();
            if (data.success) {
                const profile = data.profile;
                const userType = localStorage.getItem('user_type');
                
                let modalContent = '';
                
                if (userType === 'student') {
                    modalContent = `
                        <div class="profile-modal">
                            <h2>Student Profile</h2>
                            <div class="profile-info">
                                <div class="info-row">
                                    <strong>Name:</strong> ${profile.name}
                                </div>
                                <div class="info-row">
                                    <strong>Student ID:</strong> ${profile.student_id}
                                </div>
                                <div class="info-row">
                                    <strong>Email:</strong> ${profile.email}
                                </div>
                                <div class="info-row">
                                    <strong>Phone:</strong> ${profile.phone}
                                </div>
                                <div class="info-row">
                                    <strong>Education:</strong> ${profile.education}
                                </div>
                                <div class="info-row">
                                    <strong>Experience:</strong> ${profile.experience} years
                                </div>
                                <div class="info-row">
                                    <strong>Skills:</strong>
                                    <div class="skills-list">
                                        ${profile.skills.map(skill => `
                                            <span class="skill-tag">${skill}</span>
                                        `).join('')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                } else if (userType === 'recruiter') {
                    modalContent = `
                        <div class="profile-modal">
                            <h2>Recruiter Profile</h2>
                            <div class="profile-info">
                                <div class="info-row">
                                    <strong>Company:</strong> ${profile.company_name}
                                </div>
                                <div class="info-row">
                                    <strong>Recruiter ID:</strong> ${profile.recruiter_id}
                                </div>
                                <div class="info-row">
                                    <strong>Contact Person:</strong> ${profile.contact_person}
                                </div>
                                <div class="info-row">
                                    <strong>Email:</strong> ${profile.email}
                                </div>
                                <div class="info-row">
                                    <strong>Phone:</strong> ${profile.phone}
                                </div>
                                <div class="info-row">
                                    <strong>Industry:</strong> ${profile.industry}
                                </div>
                            </div>
                        </div>
                    `;
                }
                
                this.showModal('Profile', modalContent);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }
    
    static handleSearch(query) {
        // Implement search functionality
        console.log('Searching for:', query);
        // This would filter the current view based on the query
    }
    
    static handleFilter(filter) {
        // Implement filter functionality
        console.log('Applying filter:', filter);
        // This would filter the current view based on the filter
    }
}

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('dashboard')) {
        DashboardManager.init();
    }
});

// Export for use in HTML
window.DashboardManager = DashboardManager;