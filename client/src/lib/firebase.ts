import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  User,
  UserCredential
} from 'firebase/auth';

// Firebase configuration - temporarily disabled
const firebaseConfig = {
  apiKey: "AIzaSyCYsY6dtz8vf2hfy-G49xF9br0lw4rDHI0",
  authDomain: "basserah-fabdb.firebaseapp.com",
  projectId: "basserah-fabdb",
  storageBucket: "basserah-fabdb.firebasestorage.app",
  messagingSenderId: "30560010947",
  appId: "1:30560010947:web:4011959763b21c8d451876",
  measurementId: "G-59PYRW88K7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Email/Password Authentication
export const signInWithEmail = async (email: string, password: string): Promise<UserCredential> => {
  return await signInWithEmailAndPassword(auth, email, password);
};

export const signUpWithEmail = async (email: string, password: string): Promise<UserCredential> => {
  return await createUserWithEmailAndPassword(auth, email, password);
};

export const logout = async (): Promise<void> => {
  return await signOut(auth);
};

// Phone Authentication
export const sendPhoneOTP = async (phoneNumber: string): Promise<ConfirmationResult> => {
  // Ensure phone number has country code
  const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;

  // Initialize reCAPTCHA verifier if not already done
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
    });
  }

  return await signInWithPhoneNumber(auth, formattedPhone, window.recaptchaVerifier);
};

export const verifyPhoneOTP = async (confirmationResult: ConfirmationResult, otp: string): Promise<User> => {
  const result = await confirmationResult.confirm(otp);
  return result.user;
};

// Auth state listener
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Type declarations for window object
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}
