import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  onAuthStateChanged, signOut, reauthenticateWithPopup, browserLocalPersistence, setPersistence
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, setDoc, getDoc, deleteDoc, onSnapshot, writeBatch
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyCg2Ew6w9iAB2k_raOJJpqawbfhcgOJ-eo',
  authDomain: 'vitali-traning.firebaseapp.com',
  projectId: 'vitali-traning',
  storageBucket: 'vitali-traning.firebasestorage.app',
  messagingSenderId: '735720411365',
  appId: '1:735720411365:web:01b266524ca5745b02040c'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

// Offline-first: everything is cached on the phone and syncs when online
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

const loginProvider = new GoogleAuthProvider();
loginProvider.setCustomParameters({ prompt: 'select_account' });

export async function login() {
  try {
    await signInWithPopup(auth, loginProvider);
  } catch (e) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, loginProvider);
    } else throw e;
  }
}
getRedirectResult(auth).catch(() => {});

export const logout = () => signOut(auth);
export const onUser = (cb) => onAuthStateChanged(auth, cb);

// Google access token for the improvements Sheet (drive.file = only files this app creates)
const TOKEN_KEY = 'gsheets-token';
export async function sheetsToken(forcePrompt = false) {
  if (!forcePrompt) {
    try {
      const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null');
      if (t && t.exp > Date.now()) return t.token;
    } catch { /* ignore */ }
  }
  const p = new GoogleAuthProvider();
  p.addScope('https://www.googleapis.com/auth/drive.file');
  p.setCustomParameters({ login_hint: auth.currentUser?.email || '' });
  const res = await reauthenticateWithPopup(auth.currentUser, p);
  const cred = GoogleAuthProvider.credentialFromResult(res);
  if (!cred?.accessToken) throw new Error('No access token');
  try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: cred.accessToken, exp: Date.now() + 50 * 60e3 })); } catch { /* ignore */ }
  return cred.accessToken;
}
export const hasSheetsToken = () => { try { return (JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null')?.exp || 0) > Date.now(); } catch { return false; } };
export const clearSheetsToken = () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

// Firestore paths: users/{uid}/...
export const userDoc = (uid, ...path) => doc(db, 'users', uid, ...path);
export const userCol = (uid, name) => collection(db, 'users', uid, name);
export { setDoc, getDoc, deleteDoc, onSnapshot, writeBatch, doc };
