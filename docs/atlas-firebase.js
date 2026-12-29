import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth, GoogleAuthProvider, signInWithPopup, signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {firebaseConfig} from './race-firebase-config.js';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
 localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})
});
const google = new GoogleAuthProvider();
google.setCustomParameters({prompt: 'select_account'});

export const signInToAtlas = () => signInWithPopup(auth, google);
export const signOutOfAtlas = () => signOut(auth);
