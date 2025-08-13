// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyASWwklVN-l8L6a9MNx5pAkrKy-D2adLeY",
    authDomain: "ignite-part-share.firebaseapp.com",
    projectId: "ignite-part-share",
    storageBucket: "ignite-part-share.firebasestorage.app",
    messagingSenderId: "872823011958",
    appId: "1:872823011958:web:4f6ccf45600991446e7d57"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();

// Export for use in other files
window.auth = auth;
window.db = db; 