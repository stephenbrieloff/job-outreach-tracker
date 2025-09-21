// API Configuration
const API_BASE_URL = 'http://localhost:5000';
const API_ENDPOINTS = {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    GOOGLE_AUTH: '/api/auth/google',
    ME: '/api/auth/me',
    OUTREACH: '/api/outreach',
    DASHBOARD: '/api/outreach/dashboard'
};

// Storage keys
const STORAGE_KEYS = {
    TOKEN: 'auth_token',
    REFRESH_TOKEN: 'refresh_token',
    USER: 'user_data'
};

// DOM elements
let elements = {};

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    initializeElements();
    setupEventListeners();
    await checkAuthStatus();
    setTodayDate();
});

function initializeElements() {
    elements = {
        // Sections
        authSection: document.getElementById('authSection'),
        mainSection: document.getElementById('mainSection'),
        loadingState: document.getElementById('loadingState'),
        messageContainer: document.getElementById('messageContainer'),
        
        // Auth elements
        googleSignInBtn: document.getElementById('googleSignInBtn'),
        emailSignInBtn: document.getElementById('emailSignInBtn'),
        backToGoogleBtn: document.getElementById('backToGoogleBtn'),
        emailAuthSection: document.getElementById('emailAuthSection'),
        loginTab: document.getElementById('loginTab'),
        registerTab: document.getElementById('registerTab'),
        loginForm: document.getElementById('loginForm'),
        registerForm: document.getElementById('registerForm'),
        
        // User info
        userInfo: document.getElementById('userInfo'),
        userEmail: document.getElementById('userEmail'),
        logoutBtn: document.getElementById('logoutBtn'),
        
        // Form elements
        contactForm: document.getElementById('contactForm'),
        extractBtn: document.getElementById('extractBtn'),
        viewDashboardBtn: document.getElementById('viewDashboardBtn'),
        cancelBtn: document.getElementById('cancelBtn'),
        
        // Form inputs
        contactName: document.getElementById('contactName'),
        company: document.getElementById('company'),
        jobTitle: document.getElementById('jobTitle'),
        activityType: document.getElementById('activityType'),
        communicationMedium: document.getElementById('communicationMedium'),
        date: document.getElementById('date'),
        contactEmail: document.getElementById('contactEmail'),
        contactLinkedin: document.getElementById('contactLinkedin'),
        notes: document.getElementById('notes'),
        tags: document.getElementById('tags')
    };
}

function setupEventListeners() {
    // Google Auth
    elements.googleSignInBtn.addEventListener('click', handleGoogleSignIn);
    
    // Email Auth switching
    elements.emailSignInBtn.addEventListener('click', showEmailAuth);
    elements.backToGoogleBtn.addEventListener('click', showGoogleAuth);
    
    // Auth tab switching
    elements.loginTab?.addEventListener('click', () => switchAuthTab('login'));
    elements.registerTab?.addEventListener('click', () => switchAuthTab('register'));
    
    // Auth forms
    elements.loginForm?.addEventListener('submit', handleLogin);
    elements.registerForm?.addEventListener('submit', handleRegister);
    elements.logoutBtn?.addEventListener('click', handleLogout);
    
    // Main form
    elements.contactForm.addEventListener('submit', handleContactSubmit);
    elements.cancelBtn.addEventListener('click', clearForm);
    elements.extractBtn.addEventListener('click', extractFromPage);
    elements.viewDashboardBtn.addEventListener('click', openDashboard);
}

function switchAuthTab(tab) {
    if (tab === 'login') {
        elements.loginTab.classList.add('active');
        elements.registerTab.classList.remove('active');
        elements.loginForm.style.display = 'flex';
        elements.registerForm.style.display = 'none';
    } else {
        elements.registerTab.classList.add('active');
        elements.loginTab.classList.remove('active');
        elements.registerForm.style.display = 'flex';
        elements.loginForm.style.display = 'none';
    }
}

async function checkAuthStatus() {
    try {
        const token = await getStorageData(STORAGE_KEYS.TOKEN);
        if (!token) {
            showAuthSection();
            return;
        }

        // Verify token is still valid
        const user = await apiRequest(API_ENDPOINTS.ME, 'GET');
        if (user) {
            showMainSection(user);
        } else {
            showAuthSection();
        }
    } catch (error) {
        console.error('Auth check failed:', error);
        showAuthSection();
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        showLoading(true);
        const response = await apiRequest(API_ENDPOINTS.LOGIN, 'POST', {
            email,
            password
        });
        
        if (response.token && response.user) {
            await setStorageData({
                [STORAGE_KEYS.TOKEN]: response.token,
                [STORAGE_KEYS.REFRESH_TOKEN]: response.refreshToken,
                [STORAGE_KEYS.USER]: response.user
            });
            
            showMainSection(response.user);
            showMessage('Login successful!', 'success');
        }
    } catch (error) {
        showMessage(error.message || 'Login failed', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const firstName = document.getElementById('registerFirstName').value;
    const lastName = document.getElementById('registerLastName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    try {
        showLoading(true);
        const response = await apiRequest(API_ENDPOINTS.REGISTER, 'POST', {
            firstName,
            lastName,
            email,
            password
        });
        
        if (response.token && response.user) {
            await setStorageData({
                [STORAGE_KEYS.TOKEN]: response.token,
                [STORAGE_KEYS.REFRESH_TOKEN]: response.refreshToken,
                [STORAGE_KEYS.USER]: response.user
            });
            
            showMainSection(response.user);
            showMessage('Registration successful!', 'success');
        }
    } catch (error) {
        showMessage(error.message || 'Registration failed', 'error');
    } finally {
        showLoading(false);
    }
}

// Google OAuth Functions
async function handleGoogleSignIn() {
    try {
        showLoading(true);
        
        // Get Google OAuth token using Chrome Identity API
        const token = await new Promise((resolve, reject) => {
            chrome.identity.getAuthToken({ interactive: true }, (token) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(token);
                }
            });
        });
        
        if (!token) {
            throw new Error('Failed to get Google authentication token');
        }
        
        // Send token to our backend for verification and user creation/login
        const response = await apiRequest(API_ENDPOINTS.GOOGLE_AUTH, 'POST', { token });
        
        if (response.token && response.user) {
            await setStorageData({
                [STORAGE_KEYS.TOKEN]: response.token,
                [STORAGE_KEYS.REFRESH_TOKEN]: response.refreshToken,
                [STORAGE_KEYS.USER]: response.user
            });
            
            showMainSection(response.user);
            showMessage(
                response.isNewUser ? 'Account created successfully!' : 'Welcome back!', 
                'success'
            );
        }
        
    } catch (error) {
        console.error('Google sign-in failed:', error);
        showMessage(error.message || 'Google sign-in failed', 'error');
        
        // Clear any potentially invalid token
        chrome.identity.removeCachedAuthToken({ token: '' }, () => {});
    } finally {
        showLoading(false);
    }
}

function showEmailAuth() {
    elements.emailAuthSection.style.display = 'block';
    elements.googleSignInBtn.style.display = 'none';
    elements.emailSignInBtn.style.display = 'none';
    document.querySelector('.auth-alternatives').style.display = 'none';
    document.querySelector('.auth-welcome').style.display = 'none';
}

function showGoogleAuth() {
    elements.emailAuthSection.style.display = 'none';
    elements.googleSignInBtn.style.display = 'block';
    elements.emailSignInBtn.style.display = 'block';
    document.querySelector('.auth-alternatives').style.display = 'block';
    document.querySelector('.auth-welcome').style.display = 'block';
}

async function handleLogout() {
    try {
        // Clear Chrome extension storage
        await chrome.storage.local.clear();
        
        // Clear Google auth token if it exists
        chrome.identity.getAuthToken({ interactive: false }, (token) => {
            if (token) {
                chrome.identity.removeCachedAuthToken({ token }, () => {
                    console.log('Google auth token cleared');
                });
            }
        });
        
        showAuthSection();
        showGoogleAuth(); // Show Google auth by default
        clearForm();
        showMessage('Logged out successfully', 'success');
    } catch (error) {
        showMessage('Logout failed', 'error');
    }
}

async function handleContactSubmit(e) {
    e.preventDefault();
    
    try {
        showLoading(true);
        
        // Collect form data
        const formData = {
            name: elements.contactName.value,
            company: elements.company.value,
            activity_type: elements.activityType.value,
            date: elements.date.value,
            job_title: elements.jobTitle.value || null,
            communication_medium: elements.communicationMedium.value || null,
            contact_email: elements.contactEmail.value || null,
            contact_linkedin: elements.contactLinkedin.value || null,
            notes: elements.notes.value || null,
            tags: elements.tags.value ? elements.tags.value.split(',').map(tag => tag.trim()).filter(tag => tag) : []
        };
        
        // Collect activity purposes
        const purposeCheckboxes = document.querySelectorAll('input[name="purpose"]:checked');
        formData.activity_purpose = Array.from(purposeCheckboxes).map(cb => cb.value);
        
        const response = await apiRequest(API_ENDPOINTS.OUTREACH, 'POST', formData);
        
        if (response.entry) {
            showMessage('Contact saved successfully!', 'success');
            clearForm();
            
            // Optionally close popup after a delay
            setTimeout(() => {
                window.close();
            }, 2000);
        }
    } catch (error) {
        showMessage(error.message || 'Failed to save contact', 'error');
    } finally {
        showLoading(false);
    }
}

async function extractFromPage() {
    try {
        // Get current active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Send message to content script to extract data
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractData' });
        
        if (response && response.data) {
            populateFormWithExtractedData(response.data);
            showMessage('Data extracted from page!', 'success');
        } else {
            showMessage('Could not extract data from this page', 'error');
        }
    } catch (error) {
        console.error('Extract failed:', error);
        showMessage('Failed to extract data from page', 'error');
    }
}

function populateFormWithExtractedData(data) {
    if (data.name) elements.contactName.value = data.name;
    if (data.company) elements.company.value = data.company;
    if (data.jobTitle) elements.jobTitle.value = data.jobTitle;
    if (data.email) elements.contactEmail.value = data.email;
    if (data.linkedin) elements.contactLinkedin.value = data.linkedin;
    
    // Auto-set communication medium based on current page
    if (data.isLinkedIn) {
        elements.communicationMedium.value = 'LinkedIn Message';
    }
    
    // Auto-set activity type based on context
    if (data.isJobPosting) {
        elements.activityType.value = 'Job Application';
    } else if (data.isProfile) {
        elements.activityType.value = 'Networking Outreach';
    }
}

function clearForm() {
    elements.contactForm.reset();
    
    // Clear checkboxes
    document.querySelectorAll('input[name="purpose"]').forEach(cb => cb.checked = false);
    
    // Reset date to today
    setTodayDate();
}

function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    elements.date.value = today;
}

function openDashboard() {
    chrome.tabs.create({ url: 'http://localhost:3000' });
}

// UI State Management
function showAuthSection() {
    elements.authSection.style.display = 'block';
    elements.mainSection.style.display = 'none';
    elements.userInfo.style.display = 'none';
}

function showMainSection(user) {
    elements.authSection.style.display = 'none';
    elements.mainSection.style.display = 'block';
    elements.userInfo.style.display = 'flex';
    elements.userEmail.textContent = user.email;
}

function showLoading(show) {
    elements.loadingState.style.display = show ? 'flex' : 'none';
    
    // Disable form elements
    const formElements = document.querySelectorAll('input, select, textarea, button');
    formElements.forEach(el => el.disabled = show);
}

function showMessage(message, type = 'info') {
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;
    
    elements.messageContainer.appendChild(messageEl);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (messageEl.parentNode) {
            messageEl.parentNode.removeChild(messageEl);
        }
    }, 5000);
}

// API Helper Functions
async function apiRequest(endpoint, method = 'GET', data = null) {
    const token = await getStorageData(STORAGE_KEYS.TOKEN);
    
    const config = {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` })
        }
    };
    
    if (data && method !== 'GET') {
        config.body = JSON.stringify(data);
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP ${response.status}`);
    }
    
    const responseData = await response.json();
    
    // Handle different response formats
    if (responseData.user) return responseData; // Auth responses
    if (responseData.entry) return responseData; // Outreach responses
    if (responseData.summary) return responseData; // Dashboard responses
    
    return responseData;
}

// Chrome Storage Helpers
async function getStorageData(key) {
    return new Promise((resolve) => {
        chrome.storage.local.get([key], (result) => {
            resolve(result[key]);
        });
    });
}

async function setStorageData(data) {
    return new Promise((resolve) => {
        chrome.storage.local.set(data, resolve);
    });
}

// Form validation helpers
function validateForm() {
    let isValid = true;
    
    // Required fields
    const requiredFields = ['contactName', 'company', 'activityType', 'date'];
    
    requiredFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        const formGroup = field.closest('.form-group');
        
        if (!field.value.trim()) {
            formGroup.classList.add('error');
            isValid = false;
        } else {
            formGroup.classList.remove('error');
        }
    });
    
    // Email validation
    const emailField = elements.contactEmail;
    if (emailField.value && !isValidEmail(emailField.value)) {
        emailField.closest('.form-group').classList.add('error');
        isValid = false;
    } else {
        emailField.closest('.form-group').classList.remove('error');
    }
    
    // URL validation
    const linkedinField = elements.contactLinkedin;
    if (linkedinField.value && !isValidURL(linkedinField.value)) {
        linkedinField.closest('.form-group').classList.add('error');
        isValid = false;
    } else {
        linkedinField.closest('.form-group').classList.remove('error');
    }
    
    return isValid;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidURL(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Add form validation on submit
elements.contactForm?.addEventListener('submit', (e) => {
    if (!validateForm()) {
        e.preventDefault();
        showMessage('Please fix the errors in the form', 'error');
    }
});
