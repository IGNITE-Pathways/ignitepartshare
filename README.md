# IGNITE Part Share

A platform for FIRST Robotics teams to share and request parts, building a stronger community through collaboration.

## Features

- **User Authentication**: Secure login and registration with Firebase
- **FIRST Verification**: Verify team affiliation through dashboard screenshots
- **Part Donation**: Upload and donate surplus parts with images
- **Part Requests**: Request specific parts from the community
- **Browse Parts**: Search and filter available parts
- **Team Profiles**: Create and manage team profiles
- **Leaderboard**: Track team contributions and activity
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Firebase Setup

To get the authentication and database features working, you need to set up Firebase:

### 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name: `ignite-part-share`
4. Follow the setup wizard

### 2. Enable Authentication

1. In Firebase Console, go to "Authentication" → "Sign-in method"
2. Enable "Email/Password" authentication
3. Enable "Google" authentication (optional)

### 3. Create Firestore Database

1. Go to "Firestore Database" → "Create database"
2. Choose "Start in test mode" (for development)
3. Select a location close to your users

### 4. Set up Storage (for image uploads)

1. Go to "Storage" → "Get started"
2. Choose "Start in test mode" (for development)
3. Select a location

### 5. Get Configuration

1. Go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click "Add app" → "Web"
4. Register app with name "IGNITE Part Share"
5. Copy the configuration object

### 6. Update Configuration

Replace the placeholder values in `firebase-config.js`:

```javascript
const firebaseConfig = {
    apiKey: "your-actual-api-key",
    authDomain: "ignite-part-share.firebaseapp.com",
    projectId: "ignite-part-share",
    storageBucket: "ignite-part-share.appspot.com",
    messagingSenderId: "your-messaging-sender-id",
    appId: "your-app-id"
};
```

### 7. Set up Security Rules

#### Firestore Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Anyone can read parts, authenticated users can write
    match /parts/{partId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Only admins can read/write verification requests
    match /first-verifications/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

#### Storage Rules
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Users can upload their own images
    match /first-verification/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Authenticated users can upload part images
    match /parts/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## File Structure

```
Ignite/
├── index.html              # Homepage
├── login.html              # Login/Register page
├── profile.html            # User profile and verification
├── donate.html             # Donate parts form
├── request.html            # Request parts form
├── browse.html             # Browse available parts
├── leaderboard.html        # Team leaderboard
├── contact.html            # Contact information and FAQ
├── terms.html              # Terms of Service
├── privacy.html            # Privacy Policy
├── disclaimer.html         # Legal Disclaimer
├── cookies.html            # Cookie Policy
├── styles.css              # Main stylesheet
├── auth.js                 # Authentication logic
├── profile.js              # Profile management
├── script.js               # General JavaScript
├── firebase-config.js      # Firebase configuration
└── README.md               # This file
```

## Usage

1. **Setup**: Follow the Firebase setup instructions above
2. **Deploy**: Upload files to your web server or use Firebase Hosting
3. **Test**: Create test accounts and verify functionality

## Firebase Hosting (Optional)

To deploy to Firebase Hosting:

1. Install Firebase CLI: `npm install -g firebase-tools`
2. Login: `firebase login`
3. Initialize: `firebase init hosting`
4. Deploy: `firebase deploy`

## Security Notes

- Never commit real Firebase credentials to version control
- Use environment variables in production
- Set up proper security rules before going live
- Consider implementing admin panel for verification review

## Support

For issues or questions:
- Check Firebase documentation
- Review browser console for errors
- Ensure all Firebase services are properly configured

## License

This project is for educational and community use within the FIRST Robotics community. 