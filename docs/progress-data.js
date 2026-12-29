export function freshProgress(region = 'Middle East') {
 return {version: 1, xp: 0, answered: 0, correct: 0, visited: [], skills: {}, reviews: {}, days: [], region};
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const union = (...lists) => [...new Set(lists.flat())];
const totals = ['xp', 'answered', 'correct'];
const boardMaps = ['recallBoards', 'adminRecall', 'naming'];

export function progressPatch(before, after, operations, path = []) {
 const changes = [];
 for (const key of union(Object.keys(before), Object.keys(after))) {
  const old = before[key];
  const next = after[key];
  const field = [...path, key];
  const kind = field[0];
  if (next === undefined) {
   changes.push([key, operations.remove()]);
  } else if (record(next)) {
   const fields = progressPatch(record(old) ? old : {}, next, operations, field);
   if (Object.keys(fields).length) changes.push([key, fields]);
  } else if (Array.isArray(next)) {
   const previous = Array.isArray(old) ? old : [];
   const added = next.filter(item => !previous.includes(item));
   const removed = previous.filter(item => !next.includes(item));
   if (added.length || removed.length || old === undefined) {
    changes.push([key, removed.length || !added.length ? next : operations.add(...added)]);
   }
  } else if (old !== next) {
   const counter = field.length === 1 && totals.includes(key)
    || kind === 'adminSkills' && field.length === 3
    || kind === 'flashcards' && field[1] === 'cards' && field.length === 4 && key === 'seen';
   changes.push([key, counter ? operations.increment(next - (old ?? 0)) : next]);
  }
 }
 return Object.fromEntries(changes);
}

function importBoards(account = {}, guest = {}) {
 const boards = {...account};
 for (const [key, board] of Object.entries(guest)) {
  const existing = account[key];
  if (!existing) {
   boards[key] = board;
   continue;
  }
  const merged = {...existing, found: union(existing.found, board.found)};
  for (const help of ['assisted', 'helped']) {
   if (!(help in existing) && !(help in board)) continue;
   const independent = union(
    existing.found.filter(code => !existing[help]?.includes(code)),
    board.found.filter(code => !board[help]?.includes(code))
   );
   merged[help] = union(existing[help] || [], board[help] || []).filter(code => !independent.includes(code));
  }
  if (existing.finished || board.finished) merged.finished = true;
  boards[key] = merged;
 }
 return boards;
}

export function importBrowserProgress(account, guest) {
 const data = {...account};
 for (const field of totals) data[field] += guest[field];
 for (const field of ['days', 'visited']) data[field] = union(account[field], guest[field]);
 for (const field of ['skills', 'adminSkills']) {
  const skills = {...account[field]};
  for (const [code, ratings] of Object.entries(guest[field] || {})) {
   const current = {...skills[code]};
   for (const [skill, grade] of Object.entries(ratings)) {
    current[skill] = Math.max(current[skill] || 0, grade);
   }
   skills[code] = current;
  }
  if (Object.keys(skills).length) data[field] = skills;
 }
 for (const field of ['reviews', 'adminMistakes']) {
  if (guest[field]) data[field] = {...guest[field], ...account[field]};
 }
 if (guest.study) {
  data.study = {...guest.study,...account.study};
  for (const [key,entry] of Object.entries(guest.study)) {
   const existing = account.study?.[key];
   if (!existing || entry.stage > existing.stage) data.study[key] = entry;
  }
 }
 for (const field of boardMaps) {
  if (!guest[field]) continue;
  data[field] = field === 'naming'
   ? {...guest.naming, ...account.naming, boards: importBoards(account.naming?.boards, guest.naming.boards)}
   : importBoards(account[field], guest[field]);
 }
 if (guest.flashcards) {
  const cards = {...account.flashcards?.cards};
  for (const [key, card] of Object.entries(guest.flashcards.cards || {})) {
   const existing = cards[key];
   if (!existing) {
    cards[key] = card;
    continue;
   }
   const recent = (existing.lastReviewed || 0) >= (card.lastReviewed || 0) ? existing : card;
   cards[key] = {
    ...recent,
    saved: Boolean(existing.saved || card.saved),
    seen: (existing.seen || 0) + (card.seen || 0)
   };
  }
  data.flashcards = {...guest.flashcards, ...account.flashcards, cards};
 }
 return data;
}

export function hasLearningProgress(data) {
 return Boolean(data.xp || data.answered || data.visited.length || data.days.length
  || Object.keys(data.flashcards?.cards || {}).length || Object.keys(data.study || {}).length
  || Object.values(data.naming?.boards || {}).some(board => board.found.length)
  || Object.values(data.recallBoards || {}).some(board => board.found.length)
  || Object.values(data.adminRecall || {}).some(board => board.found.length));
}
