// Player names, per-player stats and Elo ranking. Pure logic plus localStorage, no DOM.
// Exposed on window.Ladder (and module.exports for node checks).
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name, fallback) {
    const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return s || fallback;
  }

  function idFor(name) {
    return 'p:' + name.toLowerCase(); // prefixed so names like constructor or __proto__ stay plain keys
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // Returns new ratings. score is player A's result: 1 win, 0.5 draw, 0 loss.
  function eloUpdate(ra, rb, score) {
    const ea = expected(ra, rb);
    return {
      a: Math.round(ra + K * (score - ea)),
      b: Math.round(rb + K * ((1 - score) - (1 - ea))),
    };
  }

  function newPlayer(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
  }

  function sanitize(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((key) => {
      const p = raw[key];
      if (!p || typeof p.name !== 'string') return;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      const name = cleanName(p.name, 'Player');
      out[idFor(name)] = {
        name,
        rating: num(p.rating, START_RATING),
        wins: num(p.wins, 0), losses: num(p.losses, 0), draws: num(p.draws, 0),
        streak: num(p.streak, 0), bestStreak: num(p.bestStreak, 0),
      };
    });
    return out;
  }

  // Pure: applies one finished game to a players map (mutates and returns it).
  // winner is 'a', 'b' or null for a draw. Playing yourself is ignored.
  function applyResult(players, nameA, nameB, winner) {
    const ia = idFor(nameA);
    const ib = idFor(nameB);
    if (ia === ib) return players;
    const has = (id) => Object.prototype.hasOwnProperty.call(players, id);
    const a = has(ia) ? players[ia] : (players[ia] = newPlayer(nameA));
    const b = has(ib) ? players[ib] : (players[ib] = newPlayer(nameB));
    const score = winner === 'a' ? 1 : winner === 'b' ? 0 : 0.5;
    const next = eloUpdate(a.rating, b.rating, score);
    a.rating = next.a;
    b.rating = next.b;
    if (winner === 'a' || winner === 'b') {
      const w = winner === 'a' ? a : b;
      const l = winner === 'a' ? b : a;
      w.wins += 1; w.streak += 1; w.bestStreak = Math.max(w.bestStreak, w.streak);
      l.losses += 1; l.streak = 0;
    } else {
      a.draws += 1; b.draws += 1; a.streak = 0; b.streak = 0;
    }
    return players;
  }

  // Ranked list: rating desc, then wins desc, then name.
  function ranking(players) {
    return Object.keys(players).map((id) => players[id]).sort((x, y) =>
      y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function load() {
    try {
      return sanitize(JSON.parse(global.localStorage.getItem(KEY)));
    } catch (e) {
      return {};
    }
  }

  function save(players) {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(players));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  let players = load();

  function record(nameA, nameB, winner) {
    applyResult(players, nameA, nameB, winner);
    save(players);
  }

  function clear() {
    players = {};
    save(players);
  }

  global.Ladder = {
    START_RATING, MAX_NAME, cleanName, expected, eloUpdate, applyResult, ranking,
    record, clear, all: () => ranking(players),
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Ladder;
})(typeof window !== 'undefined' ? window : globalThis);
