'use strict';

const MAP_RACE_RULES = '1';
const MAP_RACE_BESTS = 'atlas-map-race-bests-v1';
let raceLeaderboard;

async function showRaceLeaderboard() {
 const board = $('#raceLeaderboard');
 const scope = region;
 board.hidden = false;
 $('#raceBoardTitle').textContent = `${scope} leaderboard`;
 if (!raceLeaderboard) $('#raceBoardStatus').textContent = 'Loading fastest times…';
 try {
  raceLeaderboard ??= await import('./race-leaderboard.js');
  if (page === 'race' && scope === region) raceLeaderboard.showLeaderboard(scope);
 } catch {
  if (page === 'race' && scope === region) $('#raceBoardStatus').textContent = 'The leaderboard is unavailable. You can still race and share challenge links.';
 }
}

function parseMapRaceLink(hash, scopes) {
 const query = new URLSearchParams(hash.slice(1));
 const scope = query.get('race');
 const time = query.get('time');
 if (query.get('rules') !== MAP_RACE_RULES || !scopes.includes(scope)) return null;
 if (time === null) return {scope, time: null};
 if (!/^\d+$/.test(time) || !Number.isSafeInteger(Number(time)) || Number(time) < 1) return null;
 return {scope, time: Number(time)};
}

function mapRaceLink(scope, time) {
 const url = new URL(location.href);
 const params = new URLSearchParams({race: scope, rules: MAP_RACE_RULES});
 if (time !== null) params.set('time', time);
 url.search = '';
 url.hash = params.toString();
 return url.href;
}

function raceTime(ms) {
 const centiseconds = Math.round(ms / 10);
 const minutes = Math.floor(centiseconds / 6000);
 const seconds = String(Math.floor(centiseconds / 100) % 60).padStart(2, '0');
 return `${minutes}:${seconds}.${String(centiseconds % 100).padStart(2, '0')}`;
}

function readMapRaceBests() {
 try {
  const data = JSON.parse(localStorage.getItem(MAP_RACE_BESTS));
  return new Map(Object.entries(data || {}).filter(([, time]) => Number.isSafeInteger(time) && time > 0));
 } catch {
  return new Map();
 }
}

function activeMapRace(race = recallState?.race) {
 return Boolean(race && race.startedAt !== null && race.time === null);
}

function clearMapRaceLink() {
 if (new URLSearchParams(location.hash.slice(1)).has('race')) {
  history.replaceState(history.state, '', location.pathname + location.search);
 }
}

function openLinkedMapRace() {
 if (!new URLSearchParams(location.hash.slice(1)).has('race')) return;
 const invite = parseMapRaceLink(location.hash, availableStudyRegions());
 if (!invite) {
  toast('This race link is invalid or uses different rules.');
  return;
 }
 setPage('race', invite);
}

function openMapRace(invite = null) {
 const before = recallState?.race?.previousRegion ?? region;
 if (adminState) exitAdmin();
 if (recallState) saveRecallBoard();
 stopAtlasAudio();
 $('#namingPage').hidden = true;
 $('#flashcardsPage').hidden = true;
 $('#reviewPage').hidden = true;
 $('#passportPage').hidden = true;
 $('#workspace').hidden = false;
 document.body.classList.add('map-race-open');
 $('#resetMap').setAttribute('aria-label', 'Fit region');
 $('#worldMap').setAttribute('aria-label', 'Race map. Type country names to fill it or select an outline to name it.');
 page = 'race';
 $$('[data-page]').forEach(button => button.classList.toggle('active', button.dataset.page === 'race'));
 session = null;
 currentQuestion = null;
 quizAnswered = false;
 selected = null;
 selectedFeature = null;
 showLabels = false;
 region = invite?.scope ?? region;
 $('#regionSelect').value = region;
 prepareMapRace(before, invite?.time ?? null);
 $('#workspace').scrollIntoView({behavior: 'smooth', block: 'start'});
}

function prepareMapRace(previousRegion, rival) {
 const targets = pool();
 recallState = {
  region, targets, found: [], assisted: [], target: null,
  race: {startedAt: null, time: null, clock: null, previousRegion, rival}
 };
 refreshMapRace();
 showRaceLeaderboard();
 renderMapRacePanel();
 paintMap();
 setLabels();
 focusRegion();
}

function refreshMapRace() {
 $('#sectionTitle').textContent = `Map Race · ${region}`;
 $('#sectionSubtitle').textContent = 'Fill the map from memory. Fastest complete map wins.';
 $('#mapTitle').textContent = 'MAP RACE';
 $('#legendText').textContent = 'Countries to place';
 $('#regionSelect').disabled = activeMapRace();
 $('#regionSelect').setAttribute('aria-label', 'Race region');
 $('#studyRegionCaption').textContent = 'RACE REGION';
 $('#belowMap').replaceChildren();
}

function leaveMapRace() {
 raceLeaderboard?.closeLeaderboard();
 $('#raceLeaderboard').hidden = true;
 const race = recallState.race;
 clearInterval(race.clock);
 recallState = null;
 region = race.previousRegion;
 $('#regionSelect').value = region;
 $('#regionSelect').setAttribute('aria-label', 'Study region');
 $('#studyRegionCaption').textContent = 'YOUR STUDY REGION';
 $('#worldMap').setAttribute('aria-label', 'Interactive world map. Select a country to explore. Use the country list for keyboard access.');
 document.body.classList.remove('map-race-open');
 $('#resetMap').setAttribute('aria-label', 'Reset map view');
 clearMapRaceLink();
}

function renderMapRacePanel() {
 const {race, found, targets} = recallState;
 const best = readMapRaceBests().get(region);
 const timing = activeMapRace();
 const finished = race.time !== null;
 const currentTime = race.time ?? 0;
 const title = timing ? 'Name the countries' : finished ? 'Map complete' : race.rival === null ? 'Ready to race?' : 'Beat your friend’s time';
 const goal = `${targets.length} countries`;
 $('#sidePanel').innerHTML = `<div class="panel-content race-panel">
  <h2>${title}</h2>
  <div class="race-clock" id="raceClock" role="timer" aria-label="Elapsed time">${raceTime(currentTime)}</div>
  <p id="raceCount" role="status">${found.length} of ${targets.length} countries placed</p>
  <div class="quiz-track" aria-hidden="true"><span id="raceProgress" style="width:${found.length / targets.length * 100}%"></span></div>
  ${race.rival === null ? '' : `<p>Friend’s time <strong>${raceTime(race.rival)}</strong></p>`}
  ${best === undefined ? '' : `<p>Your best for ${esc(region)} <strong>${raceTime(best)}</strong></p>`}
  ${timing ? `
   <div id="recallTargetNote"></div>
   <form id="recallForm" autocomplete="off">
    <label for="recallInput">Country name</label>
    <div class="recall-input-row">
     <input id="recallInput" class="recall-input" placeholder="Type a country…" aria-describedby="recallFeedback" autocapitalize="words" spellcheck="false">
     <button type="submit" class="primary">Add</button>
    </div>
   </form>
   <div id="recallFeedback" class="recall-feedback" role="status">Press Enter to place a country. You can also name a specific outline.</div>
   <button type="button" class="secondary" id="raceRestart">Restart race</button>` : `
   <p>${finished ? mapRaceResult(race.time, race.rival) : `Name all ${goal} in any order. Your timer starts when you press Start race.`}</p>
   <button type="button" class="primary" id="raceStart">${finished ? 'Race again' : 'Start race'}</button>
   <button type="button" class="secondary" id="raceShare">${finished ? 'Copy time to challenge a friend' : 'Copy invite link'}</button>
   <a class="race-board-link" href="#raceLeaderboard">View leaderboard</a>
   <div id="raceShareArea" hidden>
    <label for="raceShareLink">Share this link</label>
    <input id="raceShareLink" class="recall-input" readonly>
    <p id="raceShareStatus" role="status"></p>
   </div>`}
 </div>`;
 if (timing) {
  $('#recallForm').onsubmit = event => {
   event.preventDefault();
   submitMapRaceGuess();
  };
  $('#raceRestart').onclick = () => {
   if (!confirm('Restart and discard this attempt?')) return;
   clearInterval(race.clock);
   prepareMapRace(race.previousRegion, race.rival);
   $('#raceStart').focus();
  };
  $('#recallInput').focus({preventScroll:true});
 } else {
  $('#raceStart').onclick = () => {
   if (finished) prepareMapRace(race.previousRegion, race.rival);
   startMapRace();
  };
  $('#raceShare').onclick = shareMapRace;
  $('.race-board-link').onclick = event => {
   event.preventDefault();
   $('#raceLeaderboard').scrollIntoView({behavior:'smooth', block:'start'});
   $('#raceBoardTitle').focus({preventScroll:true});
  };
 }
}

function startMapRace() {
 const race = recallState.race;
 race.startedAt = performance.now();
 $('#regionSelect').disabled = true;
 renderMapRacePanel();
 race.clock = setInterval(() => {
  $('#raceClock').textContent = raceTime(performance.now() - race.startedAt);
 }, 50);
}

function submitMapRaceGuess() {
 if (!activeMapRace()) return;
 const result = updateRecallFeedback(true);
 if (result?.kind !== 'valid') return;
 const {race, found, targets} = recallState;
 found.push(result.code);
 recallState.target = null;
 if (found.length === targets.length) {
  race.time = Math.max(10, Math.round((performance.now() - race.startedAt) / 10) * 10);
  clearInterval(race.clock);
  race.clock = null;
  paintMap();
  const bests = readMapRaceBests();
  if (race.time < (bests.get(region) ?? Infinity)) {
   bests.set(region, race.time);
   try {
    localStorage.setItem(MAP_RACE_BESTS, JSON.stringify(Object.fromEntries(bests)));
   } catch {
    toast('This browser couldn’t save your personal best.');
   }
  }
  $('#regionSelect').disabled = false;
  renderMapRacePanel();
  if (raceLeaderboard) {
   raceLeaderboard.postScore({region, timeMs: race.time});
  } else {
   const finishedScope = region;
   import('./race-leaderboard.js').then(leaderboard => {
    if (recallState?.race === race) leaderboard.postScore({region: finishedScope, timeMs: race.time});
   }).catch(() => {});
  }
  $('#raceShare').focus({preventScroll:true});
  return;
 }
 paintMap();
 $('#raceCount').textContent = `${found.length} of ${targets.length} countries placed`;
 $('#raceProgress').style.width = `${found.length / targets.length * 100}%`;
 $('#recallInput').value = '';
 renderRecallTarget();
 setRecallFeedback(`Added ${result.country.name}.`, 'good');
 $('#recallInput').focus({preventScroll:true});
}

function mapRaceResult(time, rival) {
 if (rival === null) return 'Share your time to give a friend a finish time to beat.';
 if (time === rival) return 'You tied!';
 const difference = Math.abs(rival - time) / 1000;
 return `You finished ${difference.toFixed(2)} s ${time < rival ? 'faster' : 'slower'} than your friend.`;
}

async function shareMapRace() {
 const link = $('#raceShareLink');
 const status = $('#raceShareStatus');
 link.value = mapRaceLink(region, recallState.race.time);
 $('#raceShareArea').hidden = false;
 try {
  await navigator.clipboard.writeText(link.value);
  status.textContent = 'Link copied. Send it to a friend.';
 } catch {
  link.focus();
  link.select();
  status.textContent = 'Copy this link and send it to a friend.';
 }
}
