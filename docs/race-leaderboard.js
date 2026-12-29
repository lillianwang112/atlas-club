import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {collection, doc, getDoc, getFirestore, limit, onSnapshot, orderBy, query, runTransaction} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import {firebaseConfig} from './race-firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
const board = document.querySelector('#raceLeaderboard');
const status = board.querySelector('#raceBoardStatus');
const accountStatus = board.querySelector('#raceAccountStatus');
const scores = board.querySelector('#raceBoardScores');
const login = board.querySelector('#raceSignIn');
const logout = board.querySelector('#raceSignOut');
const nameForm = board.querySelector('#raceNameForm');
const nameInput = board.querySelector('#raceName');
const retry = board.querySelector('#raceRetryScore');

let unsubscribe;
let scope;
let account;
let racingName;
let pendingScore;

function renderAccount() {
 login.hidden = Boolean(account);
 logout.hidden = !account;
 nameForm.hidden = !account || racingName !== null;
}

onAuthStateChanged(auth, async user => {
 account = user;
 racingName = undefined;
 retry.hidden = true;
 renderAccount();
 if (!user) {
  accountStatus.textContent = pendingScore ? 'Sign in to post this time.' : 'Sign in to post your future finishes. Anyone can view the leaderboard.';
  return;
 }
 accountStatus.textContent = 'Loading your racing name…';
 try {
  const profile = await getDoc(doc(db, 'raceProfiles', user.uid));
  if (account !== user) return;
  racingName = profile.exists() ? profile.data().name : null;
  accountStatus.textContent = racingName ? `Racing as ${racingName}` : 'Choose the public name shown next to your times.';
  nameInput.value = '';
  renderAccount();
  if (pendingScore) postScore(pendingScore);
 } catch {
  if (account === user) accountStatus.textContent = 'Couldn’t load your racing name. Try signing out and back in.';
 }
}, () => {
 accountStatus.textContent = 'Sign-in is temporarily unavailable. You can still race as a guest.';
});

login.onclick = async () => {
 login.disabled = true;
 try {
  await signInWithPopup(auth, provider);
 } catch (error) {
  if (error.code !== 'auth/popup-closed-by-user') {
   accountStatus.textContent = error.code === 'auth/popup-blocked'
    ? 'Allow pop-ups for this site, then try signing in again.'
    : 'Google sign-in is unavailable right now. You can still race as a guest.';
  }
 } finally {
  login.disabled = false;
 }
};

logout.onclick = async () => {
 try {
  await signOut(auth);
  pendingScore = undefined;
 } catch {
  accountStatus.textContent = 'Couldn’t sign out. Try again.';
 }
};

nameForm.onsubmit = async event => {
 event.preventDefault();
 const name = nameInput.value.trim();
 const user = account;
 if (!user || !name || name.length > 24) {
  accountStatus.textContent = 'Enter a racing name between 1 and 24 characters.';
  return;
 }
 const save = nameForm.querySelector('button');
 save.disabled = true;
 try {
  const profile = doc(db, 'raceProfiles', user.uid);
  const savedName = await runTransaction(db, async transaction => {
   const current = await transaction.get(profile);
   if (current.exists()) return current.data().name;
   transaction.set(profile, {name});
   return name;
  });
  if (account !== user) return;
  racingName = savedName;
  renderAccount();
  accountStatus.textContent = `Racing as ${racingName}`;
  if (pendingScore) postScore(pendingScore);
 } catch {
  if (account === user) accountStatus.textContent = 'Couldn’t save your racing name. Try again.';
 } finally {
  save.disabled = false;
 }
};

retry.onclick = () => {
 if (pendingScore) postScore(pendingScore);
};

export function showLeaderboard(region) {
 if (scope === region) return;
 closeLeaderboard();
 scope = region;
 board.querySelector('#raceBoardTitle').textContent = `${region} leaderboard`;
 status.textContent = 'Loading fastest times…';
 const topTimes = query(collection(db, 'raceLeaderboardsV1', region, 'times'), orderBy('timeMs'), limit(25));
 unsubscribe = onSnapshot(topTimes, snapshot => {
  if (scope !== region) return;
  let rank = 0;
  let previousTime;
  scores.replaceChildren(...snapshot.docs.map((entry, index) => {
   const {name, timeMs} = entry.data();
   if (timeMs !== previousTime) rank = index + 1;
   previousTime = timeMs;
   const row = document.createElement('tr');
   const rankCell = row.insertCell();
   rankCell.textContent = rank;
   row.insertCell().textContent = name;
   row.insertCell().textContent = raceTime(timeMs);
   return row;
  }));
  scores.closest('table').hidden = snapshot.empty;
  status.textContent = snapshot.empty ? 'No times posted yet. Be the first to finish.' : '';
 }, () => {
  if (scope !== region) return;
  status.textContent = 'Couldn’t load the leaderboard. Switch regions or reload to try again.';
 });
}

export function closeLeaderboard() {
 unsubscribe?.();
 unsubscribe = undefined;
 scope = undefined;
 pendingScore = undefined;
 retry.hidden = true;
 scores.replaceChildren();
 scores.closest('table').hidden = true;
 if (racingName) accountStatus.textContent = `Racing as ${racingName}`;
}

export async function postScore(score) {
 pendingScore = score;
 retry.hidden = true;
 const user = account;
 const name = racingName;
 if (!user) {
  accountStatus.textContent = 'Sign in to post this time.';
  return;
 }
 if (!name) return;
 if (score.timeMs > 604800000) {
  accountStatus.textContent = 'Runs longer than seven days are saved on this device only.';
  return;
 }
 accountStatus.textContent = 'Posting your time…';
 try {
  const entry = doc(db, 'raceLeaderboardsV1', score.region, 'times', user.uid);
  const updated = await runTransaction(db, async transaction => {
   const best = await transaction.get(entry);
   if (best.exists() && best.data().timeMs <= score.timeMs) return false;
   transaction.set(entry, {name, timeMs: score.timeMs});
   return true;
  });
  if (pendingScore !== score || account !== user) return;
  accountStatus.textContent = updated ? 'Your best time is on the leaderboard.' : 'Your faster time is already on the leaderboard.';
 } catch {
  if (pendingScore !== score || account !== user) return;
  accountStatus.textContent = 'Couldn’t post your time. Your personal best is still saved on this device.';
  retry.hidden = false;
 }
}
