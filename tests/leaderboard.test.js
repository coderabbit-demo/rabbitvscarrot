const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const scoresKey = 'rabbitvscarrot:leaderboard';
const ladderKey = 'rabbitvscarrot:ladder';

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function openTab(localStorage, withUi = false) {
  const elements = new Map();
  // Only the DOM operations used on startup and when the ladder renders.
  const element = () => ({
    value: '', parentElement: {}, dataset: {},
    children: Array.from({ length: 4 }, () => ({})),
    classList: { add() {}, remove() {} },
    appendChild() {}, addEventListener() {}, setAttribute() {},
  });
  const document = {
    createElement: element,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
  };
  const context = vm.createContext({ localStorage, document });
  context.window = context;
  const files = ['ladder', 'leaderboard'];
  if (withUi) files.push('game', 'daily', 'ai', 'adaptive', 'ui');
  for (const file of files) {
    vm.runInContext(fs.readFileSync(`src/${file}.js`, 'utf8'), context);
  }
  return context;
}

test('stale tabs keep other results and do not restore cleared entries', () => {
  const shared = storage();
  const a = openTab(shared).Leaderboard;
  const b = openTab(shared).Leaderboard;
  a.record('R', { R: 'Alice', C: 'Bob' });
  b.record('C', { R: 'Carol', C: 'Dan' });
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 1, carrot: 1, draws: 0 });
  assert.deepEqual(Object.keys(JSON.parse(shared.getItem(ladderKey)).players),
    ['p:alice', 'p:bob', 'p:carol', 'p:dan']);
  a.clear();
  assert.deepEqual(JSON.parse(shared.getItem(ladderKey)), { players: {}, names: { R: 'Carol', C: 'Dan' } });
  b.record(null, { R: 'Eve', C: 'Frank' });
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 0, carrot: 0, draws: 1 });
  assert.deepEqual(Object.keys(JSON.parse(shared.getItem(ladderKey)).players), ['p:eve', 'p:frank']);
});

test('human carrot names with the computer prefix survive bot play and reload', () => {
  const shared = storage();
  const a = openTab(shared).Leaderboard;
  const b = openTab(shared).Leaderboard;
  a.record('R', { R: 'Alice', C: 'Computer (Sam)' });
  b.record('C', { R: 'Alice', C: 'Computer (easy)', bot: true });
  const reloaded = openTab(shared, true);
  assert.equal(reloaded.document.getElementById('name-carrot').value, 'Computer (Sam)');
});

test('failed writes keep scores and ladder results for the current page', () => {
  const shared = storage();
  const tab = openTab(shared);
  tab.Leaderboard.record('R', { R: 'Alice', C: 'Bob' });
  shared.setItem = () => { throw new Error('quota'); };
  tab.Leaderboard.record('R', { R: 'Alice', C: 'Bob' });
  tab.Leaderboard.record('R', { R: 'Alice', C: 'Bob' });
  assert.match(tab.document.getElementById('draws').textContent, /^🐰 3/);
  assert.equal(JSON.parse(shared.getItem(ladderKey)).players['p:alice'].wins, 1);
});

test('recovery replays pending games over newer saved results, once per storage key', () => {
  const shared = storage();
  let blockedKey = 'both';
  const a = openTab({
    getItem: shared.getItem,
    setItem(key, value) {
      if (blockedKey === 'both' || blockedKey === key) throw new Error('quota');
      shared.setItem(key, value);
    },
  }).Leaderboard;
  const b = openTab(shared).Leaderboard;
  a.record('R', { R: 'Alice', C: 'Bob' });
  b.record('C', { R: 'Carol', C: 'Dan' });
  blockedKey = ladderKey;
  a.record('C', { R: 'Alice', C: 'Bob' });
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 1, carrot: 2, draws: 0 });
  blockedKey = null;
  a.record(null);
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 1, carrot: 2, draws: 1 });
  const { players } = JSON.parse(shared.getItem(ladderKey));
  assert.equal(players['p:alice'].wins, 1);
  assert.equal(players['p:alice'].losses, 1);
  assert.equal(players['p:dan'].wins, 1);
});

test('a tab with unreadable storage waits before attempting to persist pending results', () => {
  const shared = storage();
  let readable = false;
  const a = openTab({
    getItem(key) {
      if (!readable) throw new Error('storage blocked');
      return shared.getItem(key);
    },
    setItem: shared.setItem,
  }).Leaderboard;
  const b = openTab(shared).Leaderboard;
  b.record('C', { R: 'Carol', C: 'Dan' });
  a.record('R', { R: 'Alice', C: 'Bob' });
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 0, carrot: 1, draws: 0 });
  readable = true;
  a.record(null);
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 1, carrot: 1, draws: 1 });
  assert.equal(JSON.parse(shared.getItem(ladderKey)).players['p:dan'].wins, 1);
});

test('clear discards pending games and preserves the latest saved human names', () => {
  const shared = storage();
  let writable = false;
  const a = openTab({
    getItem: shared.getItem,
    setItem(key, value) {
      if (!writable) throw new Error('quota');
      shared.setItem(key, value);
    },
  }).Leaderboard;
  const b = openTab(shared).Leaderboard;
  a.record('R', { R: 'Alice', C: 'Bob' });
  a.clear();
  b.record('C', { R: 'Carol', C: 'Dan' });
  writable = true;
  a.record(null);
  assert.deepEqual(JSON.parse(shared.getItem(scoresKey)), { rabbit: 0, carrot: 0, draws: 1 });
  assert.deepEqual(JSON.parse(shared.getItem(ladderKey)), { players: {}, names: { R: 'Carol', C: 'Dan' } });
});
