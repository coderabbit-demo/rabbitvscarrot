const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
require('../src/game.js');

function dailyWithStorage(initial, failWrites = false) {
  let value = initial;
  const localStorage = {
    getItem: () => value,
    setItem: (key, next) => {
      if (failWrites) throw new Error('quota');
      value = next;
    },
  };
  const context = { Game, localStorage };
  vm.runInNewContext(fs.readFileSync('src/daily.js', 'utf8'), context);
  return context.Daily;
}

test('completion reconciles a later saved win after a failed write', () => {
  let day = 2;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [2026, 11, day])); }
  }
  const initial = JSON.stringify({ streak: 1, best: 1, freezes: 0, lastWin: '2026-12-01' });
  // Change the storage behind the module after the first attempted completion.
  let saved = initial;
  let writable = false;
  const context = {
    Game, Date: Clock,
    localStorage: {
      getItem: () => saved,
      setItem: (key, value) => {
        if (!writable) throw new Error('quota');
        saved = value;
      },
    },
  };
  vm.runInNewContext(fs.readFileSync('src/daily.js', 'utf8'), context);
  assert.equal(context.Daily.complete().streak, 2);
  assert.equal(context.Daily.status().streak, 2);
  saved = JSON.stringify({ streak: 3, best: 3, freezes: 0, lastWin: '2026-12-03' });
  writable = true;
  day = 4;
  assert.equal(context.Daily.complete().streak, 4);
  assert.equal(JSON.parse(saved).streak, 4);
});

test('daily puzzle is deterministic and has a forced win in two moves', () => {
  const daily = dailyWithStorage(null);
  const a = daily.puzzleFor('2026-12-04');
  const b = daily.puzzleFor('2026-12-04');
  assert.deepEqual(Array.from(a.board), Array.from(b.board));
  assert.equal(Game.findWinner(a.board), null);
  assert.equal(daily.forcedWin(a.board, 1), false);
  assert.equal(daily.forcedWin(a.board, 2), true);
  assert.equal(a.board[daily.carrotReply(a.board)], null);
});

test('invalid stored streak types do not break the game', () => {
  for (const raw of ['{"lastWin":123}', '{"streak":"2"}', '{"lastWin":"2026-02-30"}', '{']) {
    const daily = dailyWithStorage(raw);
    assert.equal(daily.status().state, 'new');
    assert.equal(daily.complete().streak, 1);
  }
});

test('valid partial legacy data keeps defaults and failed writes keep unsaved progress', () => {
  const partial = dailyWithStorage('{"best":5}');
  assert.equal(partial.status().best, 5);
  assert.equal(partial.status().freezes, 1);
  const unsaved = dailyWithStorage(null, true);
  assert.equal(unsaved.complete().streak, 1);
  assert.equal(unsaved.complete().streak, 1);
  assert.equal(unsaved.status().streak, 1);
});

test('two-player game rules remain intact', () => {
  const game = Game.createGame();
  assert.equal(game.turn, Game.PLAYERS.RABBIT);
  for (const index of [0, 3, 1, 4, 2]) assert.equal(Game.move(game, index), true);
  assert.equal(game.winner, Game.PLAYERS.RABBIT);
  assert.equal(game.over, true);
  assert.equal(Game.move(game, 5), false);
});
