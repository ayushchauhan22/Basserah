import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
if (!admin.apps || admin.apps.length === 0) {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!privateKey) {
    console.warn('Firebase private key not found, skipping Firebase admin initialization');
  } else {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
  }
}

export const firebaseAdmin = admin;

// Auth functions
export const verifyFirebaseToken = async (token: string) => {
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    throw new Error('Invalid Firebase token');
  }
};

export const getFirebaseUser = async (uid: string) => {
  try {
    const userRecord = await admin.auth().getUser(uid);
    return userRecord;
  } catch (error) {
    throw new Error('User not found in Firebase');
  }
};

export const createFirebaseUser = async (email: string, phoneNumber: string) => {
  try {
    const userRecord = await admin.auth().createUser({
      email,
      phoneNumber,
    });
    return userRecord;
  } catch (error) {
    throw new Error('Failed to create Firebase user');
  }
};
