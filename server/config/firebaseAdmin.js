
const { initializeApp, getApps, getApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

let firebaseApp = null;
let initAttempted = false;

const admin = {
  get apps() {
    return getApps();
  },
  initializeApp,
  credential: { cert },
  auth: () => getAuth(firebaseApp || getApp()),
};

function getFirebaseAdmin() {
  if (firebaseApp) return admin;

  if (getApps().length > 0) {
    firebaseApp = getApp();
    return admin;
  }

  if (initAttempted) return null;
  initAttempted = true;

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();

    let privateKey = process.env.FIREBASE_PRIVATE_KEY;

    if (privateKey) {
      privateKey = privateKey
        .trim()
        .replace(/^["']|["']$/g, '')
        .replace(/\\\\n/g, '\n')
        .replace(/\\n/g, '\n');
    }

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error('Firebase environment variables are missing.');
    }

    if (
      !privateKey.includes('-----BEGIN PRIVATE KEY-----') ||
      !privateKey.includes('-----END PRIVATE KEY-----')
    ) {
      throw new Error('Firebase private key has an invalid PEM format.');
    }

    firebaseApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });

    console.log('Firebase Admin SDK initialized successfully!');
    return admin;

  } catch (error) {
    console.error(
      'Firebase initialization failed:',
      error.message
    );
    return null;
  }
}

module.exports = { getFirebaseAdmin };

