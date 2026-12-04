// Firebase tohirgoo: Authentication, Firestore, Storage, Analytics.
// Ene config n public (web) config. Nuuts ug bish, hamgaalalt n Firestore/Storage rules deer.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyBv8r9CF5Z-73zWVdrdHPkqkNVscuxyHpw',
  authDomain: 'playnex-3bb31.firebaseapp.com',
  projectId: 'playnex-3bb31',
  storageBucket: 'playnex-3bb31.firebasestorage.app',
  messagingSenderId: '625745643874',
  appId: '1:625745643874:web:9a4de4e23a660c5697843b',
  measurementId: 'G-5SN5X2LXYW',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// 1) Authentication. Utas deer nevtreltiig AsyncStorage-d hadgalna, web deer getAuth.
let _auth;
if (Platform.OS === 'web') {
  _auth = getAuth(app);
} else {
  try {
    _auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (e) {
    _auth = getAuth(app); // hot reload deer dahin initialize hiihgui
  }
}
export const auth = _auth;

// 2) Firestore  3) Storage
export const db = getFirestore(app);
export const storage = getStorage(app);

// 4) Analytics: zuvhun web deer ajillana (utas deer firebase/analytics дэмжихгүй), busad deer aldaagui algasna.
let analyticsPromise = null;
const getAnalyticsSafe = () => {
  if (Platform.OS !== 'web') return Promise.resolve(null);
  if (!analyticsPromise) {
    analyticsPromise = import('firebase/analytics')
      .then(async (m) => ((await m.isSupported()) ? { a: m.getAnalytics(app), m } : null))
      .catch(() => null);
  }
  return analyticsPromise;
};

export async function track(name, params) {
  try {
    const x = await getAnalyticsSafe();
    if (x) x.m.logEvent(x.a, name, params);
    else if (__DEV__) console.log('[analytics]', name, params || '');
  } catch (e) {}
}
