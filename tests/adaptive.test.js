const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/adaptive.js');
require('../src/game.js');
require('../src/ai.js');

function storage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key(i) { return Array.from(values.keys())[i] || null; },
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}

test('four completed games change levels only at the specified thresholds', () => {
  const store = Adaptive.createStore(storage());
  assert.equal(store.status('Rabbit').level, 'medium');
  for (let i = 0; i < 3; i++) store.record(`win${i}`, 'Rabbit', 'medium', 1);
  assert.deepEqual(store.status('Rabbit'), { level: 'medium', gamesInBlock: 3, persistent: true });
  store.record('draw', 'Rabbit', 'medium', 0);
  assert.deepEqual(store.status('Rabbit'), { level: 'hard', gamesInBlock: 0, persistent: true });
  for (let i = 0; i < 4; i++) store.record(`loss${i}`, 'Rabbit', 'hard', -1);
  assert.equal(store.status('Rabbit').level, 'medium');
  for (let i = 0; i < 4; i++) store.record(`loss2-${i}`, 'Rabbit', 'medium', -1);
  assert.equal(store.status('Rabbit').level, 'easy');
  for (let i = 0; i < 4; i++) store.record(`loss3-${i}`, 'Rabbit', 'easy', -1);
  assert.equal(store.status('Rabbit').level, 'easy');
});

test('draws and mixed results keep the same level; stale games do not affect the next block', () => {
  const store = Adaptive.createStore(storage());
  [1, 1, -1, 0].forEach((result, i) => store.record(`mixed${i}`, 'R', 'medium', result));
  assert.deepEqual(store.status('R'), { level: 'medium', gamesInBlock: 0, persistent: true });
  [1, 1, 1, 0].forEach((result, i) => store.record(`promote${i}`, 'R', 'medium', result));
  store.record('stale', 'R', 'medium', -1);
  [0, 0, 0, 0].forEach((result, i) => store.record(`draw${i}`, 'R', 'hard', result));
  assert.deepEqual(store.status('R'), { level: 'hard', gamesInBlock: 0, persistent: true });
});

test('tabs reconcile independent results, duplicate ids, names and resets', () => {
  const shared = storage();
  const a = Adaptive.createStore(shared);
  const b = Adaptive.createStore(shared);
  a.record('one', 'Alice', 'medium', 1);
  b.record('two', 'ALICE', 'medium', 1);
  a.record('three', 'alice', 'medium', 1);
  b.record('four', 'Alice', 'medium', 0);
  a.record('four', 'Alice', 'medium', 1);
  assert.equal(a.status('Alice').level, 'hard');
  assert.equal(b.status('alice').level, 'hard');
  assert.equal(b.status('Bob').level, 'medium');
  b.reset('reset', 'alice');
  assert.deepEqual(a.status('Alice'), { level: 'medium', gamesInBlock: 0, persistent: true });
  a.record('after', 'Alice', 'medium', -1);
  assert.equal(b.status('alice').gamesInBlock, 1);
});

test('malformed and unavailable storage does not destroy in-memory progress', () => {
  const shared = storage();
  shared.setItem('rabbitvscarrot:adaptive:event:bad', '{');
  shared.setItem('rabbitvscarrot:adaptive:event:bad2', JSON.stringify({ id: 'bad2', player: 'r', type: 'game', time: 1, level: 'medium', result: 'win' }));
  const store = Adaptive.createStore(shared);
  assert.equal(store.status('R').gamesInBlock, 0);
  shared.setItem = () => { throw new Error('quota'); };
  store.record('unsaved', 'R', 'medium', 1);
  assert.deepEqual(store.status('R'), { level: 'medium', gamesInBlock: 1, persistent: false });
  assert.equal(Adaptive.createStore(null).status('R').persistent, false);
});

test('existing computer chooses a legal move at every difficulty and does not mutate the board', () => {
  for (const level of Ai.LEVELS) {
    const board = ['R', null, null, null, 'C', null, null, null, 'R'];
    const original = board.slice();
    const move = Ai.chooseMove(board, 'C', level, () => 0);
    assert.equal(board[move], null);
    assert.deepEqual(board, original);
  }
});
