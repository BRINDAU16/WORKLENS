import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyC8Q0y81OWrFYAJ0hJ_3XI9aoRZ7j_FrII',
  authDomain: 'worklens-5d82b.firebaseapp.com',
  projectId: 'worklens-5d82b',
  storageBucket: 'worklens-5d82b.firebasestorage.app',
  messagingSenderId: '779359431083',
  appId: '1:779359431083:web:0a459735f1d75423354aee',
  measurementId: 'G-CPK7DSFM1R',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

// Analytics is optional and only runs in browsers that support it.
export const analyticsPromise = typeof window === 'undefined'
  ? Promise.resolve(null)
  : isSupported().then((supported) => supported ? getAnalytics(firebaseApp) : null);
