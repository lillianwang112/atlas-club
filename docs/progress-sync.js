import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {arrayUnion, deleteField, doc, getDoc, increment, onSnapshot, runTransaction, serverTimestamp, setDoc} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {auth, db, signInToAtlas, signOutOfAtlas} from './atlas-firebase.js';
import {freshProgress, hasLearningProgress, importBrowserProgress, progressPatch} from './progress-data.js';

const dialog = document.querySelector('#accountDialog');
const accountButton = document.querySelector('#atlasAccount');
const login = document.querySelector('#accountSignIn');
const logout = document.querySelector('#accountSignOut');
const importButton = document.querySelector('#accountImport');
const syncStatus = document.querySelector('#accountSyncStatus');
const importStatus = document.querySelector('#accountImportStatus');
const browserIdKey = 'atlas-club-browser-id';
const operations = {add: arrayUnion, remove: deleteField, increment};

let account;
let accountProgress;
let baseline;
let importReceipt;
let unsubscribe;

function browserId() {
 let id = localStorage.getItem(browserIdKey);
 if (!id) {
  id = crypto.randomUUID();
  localStorage.setItem(browserIdKey, id);
 }
 return id;
}

function markWrite(ref, promise) {
 syncStatus.textContent = 'Saving your progress…';
 promise.catch(() => {
  if (accountProgress !== ref) return;
  syncStatus.textContent = 'Couldn’t sync your last change.';
  toast('Your latest progress could not be synced.');
 });
}

export function saveAccountProgress(data) {
 if (!accountProgress) return false;
 const snapshot = JSON.parse(JSON.stringify(data));
 const changes = progressPatch(baseline, snapshot, operations);
 if (Object.keys(changes).length) {
  baseline = snapshot;
  markWrite(accountProgress, setDoc(accountProgress, {data: {...changes, version: 1}}, {merge: true}));
 }
 return true;
}

export function resetAccountProgress(data) {
 if (!accountProgress) return false;
 baseline = structuredClone(data);
 markWrite(accountProgress, setDoc(accountProgress, {data}));
 return true;
}

async function checkImport() {
 importButton.hidden = true;
 importStatus.textContent = '';
 if (!accountProgress || !hasLearningProgress(readGuestProgress())) return;
 const ref = accountProgress;
 try {
  const receipt = doc(ref, 'imports', browserId());
  if ((await getDoc(receipt)).exists() || accountProgress !== ref) return;
  importReceipt = receipt;
  importButton.disabled = false;
  importButton.hidden = false;
  importStatus.textContent = 'Copy your guest progress on this browser into this account once.';
 } catch {
  if (accountProgress === ref) importStatus.textContent = 'Connect to the internet and reopen Account to import browser progress.';
 }
}

export function connectProgressSync() {
 accountButton.onclick = () => {
  dialog.showModal();
  checkImport();
 };
 dialog.querySelector('[data-close-account]').onclick = () => dialog.close();
 login.onclick = async () => {
  login.disabled = true;
  try {
   await signInToAtlas();
  } catch (error) {
   if (error.code !== 'auth/popup-closed-by-user') {
    syncStatus.textContent = error.code === 'auth/popup-blocked'
     ? 'Allow pop-ups for this site, then try again.'
     : 'Google sign-in is unavailable right now. Guest progress is still saved here.';
   }
  } finally {
   login.disabled = false;
  }
 };
 logout.onclick = async () => {
  try {
   await signOutOfAtlas();
  } catch {
   syncStatus.textContent = 'Couldn’t sign out. Try again.';
  }
 };
 importButton.onclick = async () => {
  const ref = accountProgress;
  const receipt = importReceipt;
  if (!ref || !receipt) return;
  const guest = readGuestProgress();
  importButton.disabled = true;
  importStatus.textContent = 'Importing…';
  try {
   const imported = await runTransaction(db, async transaction => {
    const existing = await transaction.get(receipt);
    if (existing.exists()) return false;
    const current = await transaction.get(ref);
    const data = current.exists() ? {...freshProgress(), ...current.data().data} : freshProgress(guest.region);
    transaction.set(ref, {data: importBrowserProgress(data, guest)});
    transaction.set(receipt, {importedAt: serverTimestamp()});
    return true;
   });
   if (accountProgress !== ref) return;
   importButton.hidden = true;
   importStatus.textContent = imported ? 'Your browser progress is in your account.' : 'This browser’s progress was already imported.';
  } catch {
   if (accountProgress !== ref) return;
   importStatus.textContent = 'Couldn’t import your progress. Connect to the internet and try again.';
   importButton.disabled = false;
  }
 };

 onAuthStateChanged(auth, user => {
  if (account !== undefined && account?.uid === user?.uid) return;
  const previousAccount = account;
  account = user;
  unsubscribe?.();
  accountProgress = user ? doc(db, 'learningProgressV1', user.uid) : undefined;
  importReceipt = undefined;
  importButton.hidden = true;
  importStatus.textContent = '';
  accountButton.textContent = user ? 'Account' : 'Sign in';
  login.hidden = Boolean(user);
  logout.hidden = !user;
  dialog.querySelector('#accountIdentity').textContent = user?.email || '';
  if (!user) {
   if (previousAccount) applyAtlasProgress(readGuestProgress(), {switchAccount: true, signedIn: false});
   syncStatus.textContent = 'Guest progress is saved on this browser. Sign in to sync across devices.';
   return;
  }

  baseline = freshProgress();
  applyAtlasProgress(baseline, {switchAccount: true});
  syncStatus.textContent = 'Loading your account progress…';
  const ref = accountProgress;
  let loadedProfile = false;
  unsubscribe = onSnapshot(ref, {includeMetadataChanges: true}, snapshot => {
   if (accountProgress !== ref) return;
   baseline = {...freshProgress(), ...snapshot.data()?.data};
   const loadRegion = !loadedProfile && snapshot.exists() && !snapshot.metadata.hasPendingWrites;
   if (snapshot.exists() || !snapshot.metadata.fromCache) loadedProfile = true;
   applyAtlasProgress(baseline, {loadRegion});
   syncStatus.textContent = snapshot.metadata.hasPendingWrites
    ? 'Changes queued for sync.'
    : snapshot.metadata.fromCache ? 'Showing cached progress. Sync resumes when connected.' : 'Your progress is synced across devices.';
  }, () => {
   if (accountProgress === ref) syncStatus.textContent = 'Couldn’t load account progress. Try reopening the app.';
  });
  if (dialog.open) checkImport();
 }, () => {
  syncStatus.textContent = 'Sign-in is temporarily unavailable. You can keep playing as a guest.';
 });
}
