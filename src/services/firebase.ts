// src/services/firebase.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import * as firebaseAuth from "firebase/auth";
import { initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// 🔒 DEFENSIVE KEY GUARDING: Fallback to mock string shapes to prevent Hermes regex matching loops from throwing a SIGABRT if secrets are missing in production.
const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSy_MockPlaceholderKeyForHermesStability",
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "://firebaseapp.com",
  projectId:
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "nextsub-production-app",
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "://appspot.com",
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    "1:000000000000:web:0000000000000000000000",
};

// Check if app has already been initialized to prevent re-binding errors across rendering loops
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// 2️⃣ Typecast the namespace with any to access the functional mobile persistence hooks safely
const reactNativePersistence = (firebaseAuth as any).getReactNativePersistence;

const auth = initializeAuth(app, {
  persistence: reactNativePersistence(AsyncStorage),
});

const db = getFirestore(app);

export { app, auth, db };
