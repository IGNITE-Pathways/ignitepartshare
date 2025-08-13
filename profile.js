// Profile management functionality
let currentTeam = null;
let foundTeam = null;

// Initialize profile page
document.addEventListener('DOMContentLoaded', function() {
    console.log('Profile page loaded, checking auth state...');
    
    // Wait for auth to be initialized
    if (typeof waitForAuth === 'function') {
        console.log('Using waitForAuth function...');
        waitForAuth(() => {
            console.log('Auth initialized, proceeding with profile page...');
            initializeProfilePage();
        });
    } else {
        // Fallback: wait a bit for auth to initialize
        console.log('waitForAuth not available, using fallback...');
        setTimeout(() => {
            console.log('Fallback timeout reached, proceeding...');
            initializeProfilePage();
        }, 1000);
    }
});

function initializeProfilePage() {
    console.log('Initializing profile page...');
    console.log('Current user:', window.currentUser);
    console.log('Auth initialized:', typeof authInitialized !== 'undefined' ? authInitialized : 'undefined');
    
    // Check authentication - try multiple sources
    let user = window.currentUser;
    if (!user && typeof auth !== 'undefined' && auth.currentUser) {
        user = auth.currentUser;
        window.currentUser = user;
        console.log('Found user from auth.currentUser:', user);
    }
    
    if (!user) {
        console.log('No current user found, redirecting to login...');
        showMessage('Please log in to access your profile', 'error');
        window.location.href = 'login.html';
        return;
    }
    
    console.log('User authenticated:', user.email);
    
    // Handle URL parameters for direct navigation
    handleURLParameters();
    
    // Check if user needs onboarding
    checkOnboardingStatus();
    
    // Initialize profile tabs
    initializeProfileTabs();
    
    // Initialize image uploads
    initializeTeamPhotoUpload();
    
    // Load user's current profile
    loadUserProfile();
    
    // Add form event listeners
    addFormEventListeners();
    setupProfileLandingButtons();
    setupTeamSearch();
}

// Handle URL parameters for direct navigation
function handleURLParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    
    if (action === 'create') {
        // Redirect to create team page
        window.location.href = 'create-team.html';
        return;
    } else if (action === 'join') {
        // Show join team tab
        document.getElementById('profile-landing').style.display = 'none';
        document.querySelector('.profile-tabs').style.display = '';
        switchProfileTab('join-team');
        document.getElementById('join-team-content').style.display = 'block';
    }
}

// Check if user needs onboarding
async function checkOnboardingStatus() {
    if (!window.currentUser) return;
    
    try {
        const userProfile = await getUserProfile(window.currentUser.uid);
        // Show landing if user has no team
        if (!userProfile || !userProfile.teamId) {
            showProfileLanding();
            // Hide tabbed interface
            document.querySelector('.profile-tabs').style.display = 'none';
            document.querySelectorAll('.profile-content').forEach(el => el.style.display = 'none');
        } else {
            // User has completed onboarding, show tabbed interface with My Profile active
            showTabbedInterface();
            switchProfileTab('my-profile');
            loadMyProfile();
            showMessage('✅ Welcome back! Your profile is complete.', 'success');
        }
    } catch (error) {
        console.error('Error checking onboarding status:', error);
        // Show landing as fallback
        showProfileLanding();
    }
}

// Show profile landing section
function showProfileLanding() {
    const landing = document.getElementById('profile-landing');
    const tabs = document.querySelector('.profile-tabs');
    const contents = document.querySelectorAll('.profile-content');
    
    if (landing) landing.style.display = 'block';
    if (tabs) tabs.style.display = 'none';
    contents.forEach(content => content.style.display = 'none');
}

    // Handle landing button logic
function setupProfileLandingButtons() {
    const createBtn = document.getElementById('landing-create-btn');
    const joinBtn = document.getElementById('landing-join-btn');
    if (createBtn) {
        createBtn.onclick = function() {
            showTabbedInterface();
            switchProfileTab('create-profile');
        };
    }
    if (joinBtn) {
        joinBtn.onclick = function() {
            showTabbedInterface();
            switchProfileTab('join-profile');
        };
    }
}

// Show tabbed interface and hide landing
function showTabbedInterface() {
    const landing = document.getElementById('profile-landing');
    const tabs = document.querySelector('.profile-tabs');
    const contents = document.querySelectorAll('.profile-content');
    
    if (landing) landing.style.display = 'none';
    if (tabs) tabs.style.display = '';
    contents.forEach(content => content.style.display = '');
}

// Start onboarding process
function startOnboarding() {
    const welcomeMessage = document.getElementById('welcome-message');
    if (welcomeMessage) {
        welcomeMessage.style.display = 'none';
    }
    
    // Show profile landing to choose create or join
    showProfileLanding();
    
    showMessage('🎯 Let\'s start by creating or joining your team profile!', 'info');
}

// Initialize profile tabs
function initializeProfileTabs() {
    const profileTabs = document.querySelectorAll('.profile-tab');
    profileTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.getAttribute('data-tab');
            switchProfileTab(targetTab);
        });
    });
}

// Switch between profile tabs
function switchProfileTab(tabName) {
    console.log('Switching to tab:', tabName);
    
    const tabs = document.querySelectorAll('.profile-tab');
    const contents = document.querySelectorAll('.profile-content');
    
    // Remove active class from all tabs and contents
    tabs.forEach(tab => tab.classList.remove('active'));
    contents.forEach(content => {
        content.classList.remove('active');
        content.style.display = 'none';
    });
    
    // Add active class to selected tab and content
    const selectedTab = document.querySelector(`[data-tab="${tabName}"]`);
    const selectedContent = document.getElementById(`${tabName}-content`);
    
    if (selectedTab) {
        selectedTab.classList.add('active');
        console.log('Activated tab:', selectedTab.textContent);
    }
    
    if (selectedContent) {
        selectedContent.classList.add('active');
        selectedContent.style.display = 'block';
        console.log('Showing content for:', tabName);
    } else {
        console.error('Content not found for tab:', tabName);
    }
}

// Add form event listeners
function addFormEventListeners() {
    const teamProfileForm = document.getElementById('team-profile-form');
    const joinTeamForm = document.getElementById('join-team-form');
    
    if (teamProfileForm) {
        teamProfileForm.addEventListener('submit', handleTeamProfileSubmit);
    }
    
    if (joinTeamForm) {
        joinTeamForm.addEventListener('submit', handleJoinTeamSubmit);
    }
}

// Load user's current profile
async function loadUserProfile() {
    if (!window.currentUser) return;
    
    try {
        const userProfile = await getUserProfile(window.currentUser.uid);
        if (userProfile) {
            // Populate team profile form
            populateTeamProfileForm(userProfile);
            
            // Check if user has a team
            if (userProfile.teamId) {
                const teamData = await getTeamProfile(userProfile.teamId);
                if (teamData) {
                    currentTeam = teamData;
                    populateTeamProfileForm(teamData);
                }
            }
            
            // Check verification status
            if (userProfile.firstVerificationStatus === 'pending') {
                showVerificationPending();
            }
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

// Load and display user's team profile
async function loadMyProfile() {
    if (!window.currentUser) return;
    
    const loadingDiv = document.getElementById('my-profile-loading');
    const contentDiv = document.getElementById('my-profile-content');
    const noTeamDiv = document.getElementById('my-profile-no-team');
    
    // Show loading
    loadingDiv.style.display = 'block';
    contentDiv.style.display = 'none';
    noTeamDiv.style.display = 'none';
    
    try {
        const userProfile = await getUserProfile(window.currentUser.uid);
        
        if (!userProfile || !userProfile.teamId) {
            // No team profile found
            loadingDiv.style.display = 'none';
            noTeamDiv.style.display = 'block';
            return;
        }
        
        // Load team data
        const teamData = await getTeamProfile(userProfile.teamId);
        
        if (!teamData) {
            // Team not found
            loadingDiv.style.display = 'none';
            noTeamDiv.style.display = 'block';
            return;
        }
        
        // Populate team profile display
        populateMyProfileDisplay(teamData);
        
        // Show content
        loadingDiv.style.display = 'none';
        contentDiv.style.display = 'block';
        
    } catch (error) {
        console.error('Error loading my profile:', error);
        loadingDiv.style.display = 'none';
        noTeamDiv.style.display = 'block';
    }
}

// Populate the My Profile display with team data
function populateMyProfileDisplay(teamData) {
    // Team basic info
    document.getElementById('my-team-name').textContent = teamData.name || 'Team Name Not Set';
    document.getElementById('my-team-number').textContent = `Team #${teamData.number || '0000'}`;
    document.getElementById('my-team-location').textContent = teamData.location || 'Location not specified';
    document.getElementById('my-team-school').textContent = teamData.school || 'School/Organization not specified';
    
    // Team photo
    const photoImg = document.getElementById('my-team-photo-img');
    const photoPlaceholder = document.getElementById('my-no-photo-placeholder');
    
    if (teamData.photoUrl) {
        photoImg.src = teamData.photoUrl;
        photoImg.style.display = 'block';
        photoPlaceholder.style.display = 'none';
    } else {
        photoImg.style.display = 'none';
        photoPlaceholder.style.display = 'flex';
    }
    
    // Team details
    document.getElementById('my-team-mission').textContent = teamData.mission || 'No mission statement provided.';
    document.getElementById('my-team-description').textContent = teamData.description || 'No description provided.';
    document.getElementById('my-team-members').textContent = teamData.members || 'No team members listed.';
    
    // Team website
    const websiteElement = document.getElementById('my-team-website');
    if (teamData.website) {
        websiteElement.innerHTML = `<a href="${teamData.website}" target="_blank" rel="noopener noreferrer">${teamData.website}</a>`;
    } else {
        websiteElement.textContent = 'No website provided.';
    }
}

// Edit my profile - switch to create profile tab with current data
function editMyProfile() {
    if (currentTeam) {
        // Populate the create profile form with current team data
        populateTeamProfileForm(currentTeam);
        // Switch to create profile tab
        switchProfileTab('create-profile');
        showMessage('Edit your team profile below. Click "Create Team Profile" to save changes.', 'info');
    } else {
        showMessage('Unable to load team data for editing.', 'error');
    }
}

// Populate team profile form
function populateTeamProfileForm(data) {
    const fields = ['team-name', 'team-number', 'team-location', 'team-school', 'team-mission', 'team-description', 'team-members', 'team-website'];
    
    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field && data[fieldId.replace('-', '')]) {
            field.value = data[fieldId.replace('-', '')];
        }
    });
}

// Handle team profile submission
async function handleTeamProfileSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const teamData = {
        name: document.getElementById('team-name').value,
        number: document.getElementById('team-number').value,
        location: document.getElementById('team-location').value,
        school: document.getElementById('team-school').value,
        mission: document.getElementById('team-mission').value,
        description: document.getElementById('team-description').value,
        members: document.getElementById('team-members').value,
        website: document.getElementById('team-website').value,
        createdBy: window.currentUser.uid,
        createdAt: new Date(),
        updatedAt: new Date()
    };
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    
    try {
        submitBtn.textContent = 'Saving...';
        submitBtn.disabled = true;
        
        // Check if team already exists
        const existingTeam = await getTeamByNumber(teamData.number);
        
        if (existingTeam && existingTeam.id !== currentTeam?.id) {
            showMessage('A team with this number already exists. Please use the "Join Team" tab to join an existing team.', 'error');
            return;
        }
        
        let teamId;
        const isEditing = currentTeam !== null;
        
        if (currentTeam) {
            // Update existing team
            teamId = currentTeam.id;
            await updateTeamProfile(teamId, teamData);
            currentTeam = { id: teamId, ...teamData };
            showMessage('Team profile updated successfully!', 'success');
        } else {
            // Create new team
            teamId = await createTeamProfile(teamData);
            currentTeam = { id: teamId, ...teamData };
            showMessage('✅ Team profile created successfully! You now have access to all features.', 'success');
        }
        
        // Update user profile with team ID
        await saveUserProfile(window.currentUser.uid, {
            teamId: teamId,
            teamNumber: teamData.number
        });
        
        // If this was a new team creation, redirect to homepage
        if (!isEditing) {
            setTimeout(() => {
                showMessage('🎉 Welcome to IGNITE Part Share!', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 3000);
            }, 2000);
        } else {
            // If editing, switch back to My Profile tab and refresh
            setTimeout(() => {
                switchProfileTab('my-profile');
                loadMyProfile();
            }, 1500);
        }
        
    } catch (error) {
        console.error('Error saving team profile:', error);
        showMessage('Error saving team profile. Please try again.', 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

// Handle join team submission
async function handleJoinTeamSubmit(event) {
    event.preventDefault();
    
    const teamNumber = document.getElementById('join-team-number').value;
    const honestyCheck = document.getElementById('honesty-check');
    const agreeTeamTerms = document.getElementById('agree-team-terms');
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    
    // Check honesty checkboxes
    if (!honestyCheck.checked) {
        showMessage('Please confirm that you are honestly joining your own team.', 'error');
        return;
    }
    
    if (!agreeTeamTerms.checked) {
        showMessage('Please agree to the team terms and privacy policy.', 'error');
        return;
    }
    
    try {
        submitBtn.textContent = 'Searching...';
        submitBtn.disabled = true;
        
        const team = await getTeamByNumber(teamNumber);
        
        if (team) {
            foundTeam = team;
            showTeamSearchResult(team);
        } else {
            showMessage('No team found with that number. Please check the team number or create a new team profile.', 'error');
        }
        
    } catch (error) {
        console.error('Error searching for team:', error);
        showMessage('Error searching for team. Please try again.', 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

// Show team search result
function showTeamSearchResult(team) {
    const resultsDiv = document.getElementById('team-search-results');
    const teamName = document.getElementById('found-team-name');
    const teamLocation = document.getElementById('found-team-location');
    const teamSchool = document.getElementById('found-team-school');
    
    teamName.textContent = team.name;
    teamLocation.textContent = team.location || 'Location not specified';
    teamSchool.textContent = team.school || 'School/Organization not specified';
    
    resultsDiv.style.display = 'block';
}

// Confirm joining team
async function confirmJoinTeam() {
    if (!foundTeam) return;
    
    try {
        // Update user profile with team ID
        await saveUserProfile(window.currentUser.uid, {
            teamId: foundTeam.id,
            teamNumber: foundTeam.number
        });
        
        currentTeam = foundTeam;
        showMessage('✅ Successfully joined team! You now have access to all features.', 'success');
        
        // Switch to My Profile tab and refresh display
        setTimeout(() => {
            switchProfileTab('my-profile');
            loadMyProfile();
        }, 1500);
        
        // Hide search results
        document.getElementById('team-search-results').style.display = 'none';
        
    } catch (error) {
        console.error('Error joining team:', error);
        showMessage('Error joining team. Please try again.', 'error');
    }
}



// Firebase functions for team management
async function createTeamProfile(teamData) {
    try {
        const docRef = await db.collection('teams').add(teamData);
        return docRef.id;
    } catch (error) {
        console.error('Error creating team profile:', error);
        throw error;
    }
}

async function updateTeamProfile(teamId, teamData) {
    try {
        await db.collection('teams').doc(teamId).update(teamData);
    } catch (error) {
        console.error('Error updating team profile:', error);
        throw error;
    }
}

async function getTeamProfile(teamId) {
    try {
        const doc = await db.collection('teams').doc(teamId).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() };
        }
        return null;
    } catch (error) {
        console.error('Error getting team profile:', error);
        return null;
    }
}

async function getTeamByNumber(teamNumber) {
    try {
        const querySnapshot = await db.collection('teams').where('number', '==', teamNumber).get();
        if (!querySnapshot.empty) {
            const doc = querySnapshot.docs[0];
            return { id: doc.id, ...doc.data() };
        }
        return null;
    } catch (error) {
        console.error('Error getting team by number:', error);
        return null;
    }
}

// Show message function
function showMessage(message, type = 'info') {
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `auth-message auth-message-${type}`;
    messageDiv.textContent = message;
    
    // Add to page
    const profileContainer = document.querySelector('.profile-container');
    if (profileContainer) {
        profileContainer.insertBefore(messageDiv, profileContainer.firstChild);
        
        // Remove message after 5 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 5000);
    }
}

// Handle image selection
function handleImageSelection(file, uploadArea, imagePreview, previewImg) {
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showMessage('Please select a valid image file', 'error');
        return;
    }
    
    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
        showMessage('Image size must be less than 10MB', 'error');
        return;
    }
    
    // Create preview
    const reader = new FileReader();
    reader.onload = function(e) {
        previewImg.src = e.target.result;
        uploadArea.style.display = 'none';
        imagePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

// Initialize team photo upload
function initializeTeamPhotoUpload() {
    const fileInput = document.getElementById('team-photo');
    const uploadArea = document.getElementById('team-photo-upload-area');
    const imagePreview = document.getElementById('team-photo-preview');
    const previewImg = document.getElementById('team-photo-preview-img');
    
    if (!fileInput || !uploadArea || !imagePreview || !previewImg) return;
    
    // Handle file selection
    fileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            handleImageSelection(file, uploadArea, imagePreview, previewImg);
        }
    });
    
    // Handle drag and drop
    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                fileInput.files = files;
                handleImageSelection(file, uploadArea, imagePreview, previewImg);
            }
        }
    });
    
    // Handle click to upload
    uploadArea.addEventListener('click', function() {
        fileInput.click();
    });
}

// Remove team photo
function removeTeamPhoto() {
    const fileInput = document.getElementById('team-photo');
    const uploadArea = document.getElementById('team-photo-upload-area');
    const imagePreview = document.getElementById('team-photo-preview');
    
    if (fileInput) fileInput.value = '';
    if (uploadArea) uploadArea.style.display = 'block';
    if (imagePreview) imagePreview.style.display = 'none';
}

// Setup team search functionality
function setupTeamSearch() {
    const searchBtn = document.getElementById('landing-search-btn');
    const searchInput = document.getElementById('landing-team-search');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', handleTeamSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleTeamSearch();
            }
        });
    }
}

// Handle team search
async function handleTeamSearch() {
    const searchInput = document.getElementById('landing-team-search');
    const searchBtn = document.getElementById('landing-search-btn');
    const resultsDiv = document.getElementById('landing-search-results');
    const teamFoundDiv = document.getElementById('landing-team-found');
    const teamNotFoundDiv = document.getElementById('landing-team-not-found');
    
    if (!searchInput || !searchBtn || !resultsDiv) return;
    
    const teamNumber = searchInput.value.trim();
    
    if (!teamNumber) {
        showMessage('Please enter a team number to search', 'error');
        return;
    }
    
    const originalText = searchBtn.innerHTML;
    
    try {
        searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
        searchBtn.disabled = true;
        
        const team = await getTeamByNumber(teamNumber);
        
        resultsDiv.style.display = 'block';
        
        if (team) {
            // Team found
            teamFoundDiv.style.display = 'block';
            teamNotFoundDiv.style.display = 'none';
            
            // Populate team info
            document.getElementById('landing-found-team-name').textContent = team.name;
            document.getElementById('landing-found-team-location').textContent = team.location || 'Location not specified';
            document.getElementById('landing-found-team-school').textContent = team.school || 'School/Organization not specified';
            
            // Store found team for joining
            window.foundTeamForJoining = team;
            
        } else {
            // Team not found
            teamFoundDiv.style.display = 'none';
            teamNotFoundDiv.style.display = 'block';
            window.foundTeamForJoining = null;
        }
        
    } catch (error) {
        console.error('Error searching for team:', error);
        showMessage('Error searching for team. Please try again.', 'error');
        resultsDiv.style.display = 'none';
    } finally {
        searchBtn.innerHTML = originalText;
        searchBtn.disabled = false;
    }
}

// Join found team from landing page
async function joinFoundTeam() {
    if (!window.foundTeamForJoining) {
        showMessage('No team selected to join', 'error');
        return;
    }
    
    try {
        // Update user profile with team ID
        await saveUserProfile(window.currentUser.uid, {
            teamId: window.foundTeamForJoining.id,
            teamNumber: window.foundTeamForJoining.number
        });
        
        currentTeam = window.foundTeamForJoining;
        showMessage('✅ Successfully joined team! You now have access to all features.', 'success');
        
        // Switch to My Profile tab and refresh display
        setTimeout(() => {
            switchProfileTab('my-profile');
            loadMyProfile();
        }, 1500);
        
    } catch (error) {
        console.error('Error joining team:', error);
        showMessage('Error joining team. Please try again.', 'error');
    }
}

// Create new team from landing page
function createNewTeam() {
    showTabbedInterface();
    switchProfileTab('create-profile');
}

// Make functions globally available
window.removeTeamPhoto = removeTeamPhoto;
window.confirmJoinTeam = confirmJoinTeam;
window.joinFoundTeam = joinFoundTeam;
window.createNewTeam = createNewTeam;
window.editMyProfile = editMyProfile; 