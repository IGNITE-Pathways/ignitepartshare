// Authentication state management
let currentUser = null;
window.isFirstVerified = false;
let authInitialized = false;

// Initialize authentication
function initializeAuth() {
    if (authInitialized) return;
    
    console.log('Initializing authentication...');
    
    // Check authentication state on page load
    auth.onAuthStateChanged(async (user) => {
        console.log('Auth state changed:', user ? 'User logged in' : 'User logged out');
        
        if (user) {
            currentUser = user;
            window.currentUser = user;
            updateUIForUser(user);
            console.log('User is signed in:', user.email);
            
            // Check FIRST verification status
            await checkFirstVerificationStatus();
        } else {
            currentUser = null;
            window.currentUser = null;
            window.isFirstVerified = false;
            updateUIForGuest();
            console.log('User is signed out');
        }
        authInitialized = true;
    });
}

// Initialize auth when Firebase is ready
if (typeof auth !== 'undefined') {
    initializeAuth();
} else {
    // Wait for Firebase to be ready
    document.addEventListener('DOMContentLoaded', function() {
        if (typeof auth !== 'undefined') {
            initializeAuth();
        }
    });
}

// Update UI for authenticated user
function updateUIForUser(user) {
    const loginBtn = document.querySelector('.login-btn');
    const userMenu = document.querySelector('.user-menu');
    const authRequiredItems = document.querySelectorAll('.auth-required');
    const navContainer = document.querySelector('.nav-container');
    
    if (loginBtn) {
        loginBtn.style.display = 'none';
    }
    
    if (userMenu) {
        userMenu.style.display = 'flex';
        userMenu.classList.remove('logged-out');
        const profileLink = userMenu.querySelector('.profile-link');
        
        if (profileLink) {
            profileLink.innerHTML = `<i class="fas fa-user"></i> Profile`;
        }
    }
    
    // Add logged-in class to nav container
    if (navContainer) {
        navContainer.classList.add('logged-in');
    }
    
    // Show auth-required navigation items
    authRequiredItems.forEach(item => {
        item.style.display = 'block';
    });
    
    // Update forms to include user info
    updateFormsWithUserInfo(user);
    
    // Show optional verification notice (only once per session)
    if (!sessionStorage.getItem('verification-notice-shown')) {
        setTimeout(() => {
            showMessage('💡 Tip: You can verify your FIRST affiliation in your profile for enhanced features', 'info');
            sessionStorage.setItem('verification-notice-shown', 'true');
        }, 2000);
    }
}

// Update UI for guest user
function updateUIForGuest() {
    const loginBtn = document.querySelector('.login-btn');
    const userMenu = document.querySelector('.user-menu');
    const authRequiredItems = document.querySelectorAll('.auth-required');
    const navContainer = document.querySelector('.nav-container');
    
    if (loginBtn) {
        loginBtn.style.display = 'block';
    }
    
    if (userMenu) {
        userMenu.style.display = 'none';
        userMenu.classList.add('logged-out');
    }
    
    // Remove logged-in class from nav container
    if (navContainer) {
        navContainer.classList.remove('logged-in');
    }
    
    // Hide auth-required navigation items
    authRequiredItems.forEach(item => {
        item.style.display = 'none';
    });
}

// Update forms with user information
function updateFormsWithUserInfo(user) {
    // Update donate form
    const donateTeamField = document.getElementById('team-number');
    if (donateTeamField && !donateTeamField.value) {
        // Get team number from user profile
        getUserProfile(user.uid).then(profile => {
            if (profile && profile.teamNumber) {
                donateTeamField.value = profile.teamNumber;
            }
        });
    }
    
    // Update request form
    const requestTeamField = document.getElementById('request-team-number');
    if (requestTeamField && !requestTeamField.value) {
        getUserProfile(user.uid).then(profile => {
            if (profile && profile.teamNumber) {
                requestTeamField.value = profile.teamNumber;
            }
        });
    }
}

// Handle login form submission
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const verificationForm = document.getElementById('first-verification-form');
    if (verificationForm) {
        verificationForm.addEventListener('submit', handleFirstVerification);
    }
    
    // Auth tab switching
    const authTabs = document.querySelectorAll('.auth-tab');
    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.getAttribute('data-tab');
            switchAuthTab(targetTab);
        });
    });
    
    // Check for hash in URL to show specific tab
    if (window.location.hash === '#register') {
        switchAuthTab('register');
    }
    
    // Handle password reset from URL
    handlePasswordResetFromURL();
    
    // Restore remember me preference
    restoreRememberMePreference();
});

// Handle login
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    // Validation
    if (!email || !password) {
        showMessage('Please fill in all required fields', 'error');
        return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Please enter a valid email address', 'error');
        return;
    }
    
    try {
        submitBtn.textContent = 'Signing In...';
        submitBtn.disabled = true;
        
        // Get remember me preference
        const rememberMe = document.getElementById('remember-me').checked;
        
        // Save the preference for future logins
        saveRememberMePreference(rememberMe);
        
        // Use enhanced login function with proper persistence handling
        const userCredential = await handleLoginWithPersistence(email, password, rememberMe);
        const user = userCredential.user;
        
        showMessage('Successfully signed in! Welcome back!', 'success');
        
        // Redirect to profile page for onboarding (FIRST verification + team setup)
        setTimeout(() => {
            window.location.href = 'profile.html';
        }, 1500);
        
    } catch (error) {
        console.error('Login error:', error);
        showMessage(getErrorMessage(error.code), 'error');
    } finally {
        submitBtn.textContent = 'Sign In';
        submitBtn.disabled = false;
    }
}

// Restore remember me preference from localStorage
function restoreRememberMePreference() {
    const rememberMeCheckbox = document.getElementById('remember-me');
    if (rememberMeCheckbox) {
        const savedPreference = localStorage.getItem('rememberMePreference');
        if (savedPreference === 'true') {
            rememberMeCheckbox.checked = true;
        }
    }
}

// Save remember me preference to localStorage
function saveRememberMePreference(rememberMe) {
    localStorage.setItem('rememberMePreference', rememberMe.toString());
}

// Clear remember me preference from localStorage
function clearRememberMePreference() {
    localStorage.removeItem('rememberMePreference');
}

// Enhanced login function with proper persistence handling
async function handleLoginWithPersistence(email, password, rememberMe) {
    try {
        // Set persistence BEFORE signing in
        if (rememberMe) {
            await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        } else {
            await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
        }
        
        // Now sign in with the set persistence
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        return userCredential;
    } catch (error) {
        throw error;
    }
}

// Handle registration
async function handleRegister(event) {
    event.preventDefault();
    
    const name = document.getElementById('register-name').value.trim();
    const teamNumber = document.getElementById('register-team').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    const agreeTerms = document.getElementById('agree-terms').checked;
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    // Enhanced validation
    if (!name || !teamNumber || !email || !password || !confirmPassword) {
        showMessage('Please fill in all required fields', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage('Password must be at least 6 characters long', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showMessage('Passwords do not match', 'error');
        return;
    }
    
    if (!agreeTerms) {
        showMessage('Please agree to the Terms of Service and Privacy Policy', 'error');
        return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Please enter a valid email address', 'error');
        return;
    }
    
    // Validate team number (should be numeric)
    if (!/^\d+$/.test(teamNumber)) {
        showMessage('Team number should contain only numbers', 'error');
        return;
    }
    
    try {
        submitBtn.textContent = 'Creating Account...';
        submitBtn.disabled = true;
        
        // Create user account
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Update user profile
        await user.updateProfile({
            displayName: name
        });
        
        // Save additional user data to Firestore
        await saveUserProfile(user.uid, {
            name: name,
            teamNumber: teamNumber,
            email: email,
            createdAt: new Date(),
            role: 'team_member',
            firstVerificationSubmitted: false,
            firstVerificationStatus: 'not_submitted'
        });
        
        showMessage('Account created successfully! Redirecting to profile...', 'success');
        
        // Redirect to profile page after successful registration
        setTimeout(() => {
            window.location.href = 'profile.html';
        }, 2000);
        
    } catch (error) {
        console.error('Registration error:', error);
        showMessage(getErrorMessage(error.code), 'error');
    } finally {
        submitBtn.textContent = 'Create Account';
        submitBtn.disabled = false;
    }
}

// Google Sign In
async function signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    
    try {
        const result = await auth.signInWithPopup(provider);
        const user = result.user;
        
        // Check if this is a new user
        if (result.additionalUserInfo.isNewUser) {
            // Prompt for team number
            const teamNumber = prompt('Please enter your team number:');
            if (teamNumber) {
                await saveUserProfile(user.uid, {
                    name: user.displayName,
                    teamNumber: teamNumber,
                    email: user.email,
                    createdAt: new Date(),
                    role: 'team_member'
                });
            }
        }
        
        showMessage('Successfully signed in with Google!', 'success');
        
        // Redirect to profile page
        setTimeout(() => {
            window.location.href = 'profile.html';
        }, 1500);
        
    } catch (error) {
        console.error('Google sign-in error:', error);
        showMessage(getErrorMessage(error.code), 'error');
    }
}

// Sign out
async function signOut() {
    try {
        await auth.signOut();
        
        // Clear remember me preference on sign out
        clearRememberMePreference();
        
        showMessage('Successfully signed out', 'success');
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Sign out error:', error);
        showMessage('Error signing out', 'error');
    }
}

// Save user profile to Firestore
async function saveUserProfile(uid, profileData) {
    try {
        await db.collection('users').doc(uid).set(profileData);
        console.log('User profile saved successfully');
    } catch (error) {
        console.error('Error saving user profile:', error);
        throw error;
    }
}

// Get user profile from Firestore
async function getUserProfile(uid) {
    try {
        const doc = await db.collection('users').doc(uid).get();
        if (doc.exists) {
            return doc.data();
        } else {
            console.log('No user profile found');
            return null;
        }
    } catch (error) {
        console.error('Error getting user profile:', error);
        return null;
    }
}

// Switch between login and register tabs
function switchAuthTab(tabName) {
    const tabs = document.querySelectorAll('.auth-tab');
    const contents = document.querySelectorAll('.auth-content');
    
    // Remove active class from all tabs and contents
    tabs.forEach(tab => tab.classList.remove('active'));
    contents.forEach(content => content.classList.remove('active'));
    
    // Add active class to selected tab and content
    const selectedTab = document.querySelector(`[data-tab="${tabName}"]`);
    const selectedContent = document.getElementById(`${tabName}-content`);
    
    if (selectedTab) selectedTab.classList.add('active');
    if (selectedContent) selectedContent.classList.add('active');
}

// Show forgot password form
function showForgotPassword() {
    // Create modal overlay
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'forgot-password-modal';
    modalOverlay.innerHTML = `
        <div class="forgot-password-content">
            <div class="forgot-password-header">
                <h3>Reset Password</h3>
                <button class="close-modal" onclick="closeForgotPasswordModal()">&times;</button>
            </div>
            <div class="forgot-password-body">
                <p>Enter your email address and we'll send you a link to reset your password.</p>
                <form id="forgotPasswordForm">
                    <div class="form-group">
                        <label for="reset-email">Email Address</label>
                        <input type="email" id="reset-email" required placeholder="your.email@example.com">
                    </div>
                    <div class="forgot-password-buttons">
                        <button type="submit" class="btn btn-primary">Send Reset Link</button>
                        <button type="button" class="btn btn-secondary" onclick="closeForgotPasswordModal()">Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    // Add modal to page
    document.body.appendChild(modalOverlay);
    
    // Focus on email input
    setTimeout(() => {
        const emailInput = document.getElementById('reset-email');
        if (emailInput) {
            emailInput.focus();
        }
    }, 100);
    
    // Handle form submission
    const form = document.getElementById('forgotPasswordForm');
    form.addEventListener('submit', handleForgotPasswordSubmit);
    
    // Close modal when clicking overlay
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            closeForgotPasswordModal();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', handleEscapeKey);
}

// Handle forgot password form submission
async function handleForgotPasswordSubmit(event) {
    event.preventDefault();
    
    const email = document.getElementById('reset-email').value.trim();
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    // Validation
    if (!email) {
        showMessage('Please enter your email address', 'error');
        return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Please enter a valid email address', 'error');
        return;
    }
    
    try {
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        await auth.sendPasswordResetEmail(email);
        
        // Show success message in modal
        const modalBody = document.querySelector('.forgot-password-body');
        modalBody.innerHTML = `
            <div class="forgot-password-success">
                <i class="fas fa-check-circle"></i>
                <h4>Reset Link Sent!</h4>
                <p>We've sent a password reset link to <strong>${email}</strong></p>
                <p>Please check your email and follow the instructions to reset your password.</p>
                <div class="forgot-password-buttons">
                    <button type="button" class="btn btn-primary" onclick="closeForgotPasswordModal()">Close</button>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Password reset error:', error);
        showMessage(getErrorMessage(error.code), 'error');
        submitBtn.textContent = 'Send Reset Link';
        submitBtn.disabled = false;
    }
}

// Close forgot password modal
function closeForgotPasswordModal() {
    const modal = document.querySelector('.forgot-password-modal');
    if (modal) {
        modal.remove();
    }
    document.removeEventListener('keydown', handleEscapeKey);
}

// Handle Escape key to close modal
function handleEscapeKey(event) {
    if (event.key === 'Escape') {
        closeForgotPasswordModal();
    }
}

// Handle password reset from URL (when user clicks email link)
function handlePasswordResetFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    const actionCode = urlParams.get('oobCode');
    
    if (mode === 'resetPassword' && actionCode) {
        // Create password reset form
        const resetForm = document.createElement('div');
        resetForm.className = 'password-reset-form';
        resetForm.innerHTML = `
            <div class="password-reset-content">
                <div class="password-reset-header">
                    <h3>Set New Password</h3>
                </div>
                <div class="password-reset-body">
                    <p>Please enter your new password below.</p>
                    <form id="newPasswordForm">
                        <div class="form-group">
                            <label for="new-password">New Password</label>
                            <input type="password" id="new-password" required placeholder="Enter new password" minlength="6">
                        </div>
                        <div class="form-group">
                            <label for="confirm-new-password">Confirm New Password</label>
                            <input type="password" id="confirm-new-password" required placeholder="Confirm new password" minlength="6">
                        </div>
                        <div class="password-reset-buttons">
                            <button type="submit" class="btn btn-primary">Reset Password</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(resetForm);
        
        // Handle form submission
        const form = document.getElementById('newPasswordForm');
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            
            const newPassword = document.getElementById('new-password').value;
            const confirmPassword = document.getElementById('confirm-new-password').value;
            const submitBtn = event.target.querySelector('button[type="submit"]');
            
            // Validation
            if (newPassword.length < 6) {
                showMessage('Password must be at least 6 characters long', 'error');
                return;
            }
            
            if (newPassword !== confirmPassword) {
                showMessage('Passwords do not match', 'error');
                return;
            }
            
            try {
                submitBtn.textContent = 'Resetting...';
                submitBtn.disabled = true;
                
                await auth.confirmPasswordReset(actionCode, newPassword);
                
                // Show success message
                const resetBody = document.querySelector('.password-reset-body');
                resetBody.innerHTML = `
                    <div class="password-reset-success">
                        <i class="fas fa-check-circle"></i>
                        <h4>Password Reset Successful!</h4>
                        <p>Your password has been successfully reset.</p>
                        <div class="password-reset-buttons">
                            <a href="login.html" class="btn btn-primary">Go to Login</a>
                        </div>
                    </div>
                `;
                
            } catch (error) {
                console.error('Password reset error:', error);
                showMessage(getErrorMessage(error.code), 'error');
                submitBtn.textContent = 'Reset Password';
                submitBtn.disabled = false;
            }
        });
    }
}

// Show message to user
function showMessage(message, type = 'info') {
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `auth-message auth-message-${type}`;
    messageDiv.textContent = message;
    
    // Add to page
    const authForm = document.querySelector('.auth-form');
    if (authForm) {
        authForm.insertBefore(messageDiv, authForm.firstChild);
        
        // Remove message after 5 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 5000);
    }
}

// Get user-friendly error messages
function getErrorMessage(errorCode) {
    const errorMessages = {
        'auth/user-not-found': 'No account found with this email address.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/email-already-in-use': 'An account with this email already exists.',
        'auth/weak-password': 'Password should be at least 6 characters long.',
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
        'auth/network-request-failed': 'Network error. Please check your connection.',
        'auth/popup-closed-by-user': 'Sign-in popup was closed.',
        'auth/cancelled-popup-request': 'Sign-in was cancelled.',
        'auth/account-exists-with-different-credential': 'An account already exists with the same email address but different sign-in credentials.',
        'auth/operation-not-allowed': 'Email/password accounts are not enabled. Please contact support.',
        'auth/user-disabled': 'This account has been disabled. Please contact support.',
        'auth/invalid-credential': 'Invalid login credentials. Please check your email and password.',
        'auth/user-mismatch': 'The provided credentials do not correspond to the previously signed in user.',
        'auth/requires-recent-login': 'This operation is sensitive and requires recent authentication. Please log in again.',
        'auth/too-many-requests': 'Too many failed login attempts. Please try again later or reset your password.',
        'auth/missing-email': 'Please enter your email address.',
        'auth/invalid-action-code': 'The password reset link is invalid or has expired.',
        'auth/expired-action-code': 'The password reset link has expired. Please request a new one.',
        'auth/invalid-continue-uri': 'Invalid redirect URL. Please try again.',
        'auth/unauthorized-continue-uri': 'Unauthorized redirect URL. Please try again.',
        'auth/action-code-expired': 'The password reset link has expired. Please request a new one.',
        'auth/invalid-action-code': 'The password reset link is invalid. Please request a new one.'
    };
    
    return errorMessages[errorCode] || 'An error occurred. Please try again.';
}

// Check if user is authenticated
function isAuthenticated() {
    return auth.currentUser !== null;
}

// Get current user
function getCurrentUser() {
    return auth.currentUser;
}

// Check if user is FIRST verified
function isFirstVerified() {
    return window.isFirstVerified;
}

// Wait for authentication to be ready
function waitForAuth(callback) {
    if (authInitialized) {
        callback();
    } else {
        setTimeout(() => waitForAuth(callback), 100);
    }
}

// Handle FIRST verification
async function handleFirstVerification(event) {
    event.preventDefault();
    
    const dashboardImage = document.getElementById('first-dashboard-image').files[0];
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    if (!dashboardImage) {
        showMessage('Please upload a screenshot of your FIRST Dashboard', 'error');
        return;
    }
    
    // Validate file type
    if (!dashboardImage.type.startsWith('image/')) {
        showMessage('Please select a valid image file', 'error');
        return;
    }
    
    // Validate file size (10MB limit)
    if (dashboardImage.size > 10 * 1024 * 1024) {
        showMessage('Image size must be less than 10MB', 'error');
        return;
    }
    
    try {
        submitBtn.textContent = 'Verifying...';
        submitBtn.disabled = true;
        
        // Upload image to Firebase Storage
        const storageRef = firebase.storage().ref();
        const imageRef = storageRef.child(`first-verification/${currentUser.uid}/${Date.now()}_dashboard.png`);
        const snapshot = await imageRef.put(dashboardImage);
        const downloadURL = await snapshot.ref.getDownloadURL();
        
        // Save verification request to Firestore
        await db.collection('first-verifications').doc(currentUser.uid).set({
            userId: currentUser.uid,
            userEmail: currentUser.email,
            dashboardImageURL: downloadURL,
            submittedAt: new Date(),
            status: 'pending',
            reviewedBy: null,
            reviewedAt: null
        });
        
        // Update user profile
        await saveUserProfile(currentUser.uid, {
            firstVerificationSubmitted: true,
            firstVerificationStatus: 'pending'
        });
        
        showMessage('FIRST verification submitted successfully! Our team will review your submission within 24-48 hours.', 'success');
        
        // Hide verification form and show pending message
        const verificationForm = document.getElementById('first-verification-form');
        const pendingMessage = document.getElementById('verification-pending');
        if (verificationForm) verificationForm.style.display = 'none';
        if (pendingMessage) pendingMessage.style.display = 'block';
        
    } catch (error) {
        console.error('FIRST verification error:', error);
        showMessage('Error submitting verification. Please try again.', 'error');
    } finally {
        submitBtn.textContent = 'Submit Verification';
        submitBtn.disabled = false;
    }
}

// Check FIRST verification status
async function checkFirstVerificationStatus() {
    if (!currentUser) return false;
    
    try {
        const userProfile = await getUserProfile(currentUser.uid);
        if (userProfile && userProfile.firstVerificationStatus === 'approved') {
            window.isFirstVerified = true;
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error checking FIRST verification status:', error);
        return false;
    }
}

// Require authentication for protected actions
function requireAuth(action) {
    if (!auth.currentUser) {
        showMessage('Please log in to access this feature', 'error');
        window.location.href = 'login.html';
        return false;
    }
    
    // Allow access once logged in - verification is optional
    return true;
}

// Export functions for use in other files
window.auth = {
    signOut,
    signInWithGoogle,
    isAuthenticated,
    getCurrentUser,
    getUserProfile
}; 