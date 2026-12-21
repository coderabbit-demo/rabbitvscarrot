// Player names, per-player stats and Elo ratings. Pure logic, no DOM access.
// Exposed on window.Players (and module.exports under node for quick checks).
(function (global) {
  const START_RATING = 1000;
  const MAX_NAME = 16;
  const K_PROVISIONAL = 40; // first games move ratings faster
  const K_STANDARD = 20;
  const PROVISIONAL_GAMES = 10;

  // Trim, collapse whitespace and cap the length. Returns '' when nothing usable is left.
  function cleanName(raw) {
    return String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();
  }

  function nameKey(name) {
    return cleanName(name).toLowerCase();
  }

  function emptyStore() {
    return { players: [] };
  }

  // Accepts anything (e.g. parsed localStorage JSON) and returns a well-formed store.
  function sanitize(data) {
    const store = emptyStore();
    const list = data && Array.isArray(data.players) ? data.players : [];
    const seen = new Set();
    list.forEach((p) => {
      if (!p || typeof p !== 'object') return;
      const name = cleanName(p.name);
      const key = nameKey(name);
      if (!key || seen.has(key)) return;
      const num = (v, fallback) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback);
      seen.add(key);
      store.players.push({
        name,
        rating: Number.isFinite(p.rating) ? Math.round(p.rating) : START_RATING,
        wins: num(p.wins, 0),
        losses: num(p.losses, 0),
        draws: num(p.draws, 0),
      });
    });
    return store;
  }

  function games(p) {
    return p.wins + p.losses + p.draws;
  }

  function findPlayer(store, name) {
    const key = nameKey(name);
    return store.players.find((p) => nameKey(p.name) === key) || null;
  }

  function getOrCreate(store, name) {
    let p = findPlayer(store, name);
    if (!p) {
      p = { name: cleanName(name), rating: START_RATING, wins: 0, losses: 0, draws: 0 };
      store.players.push(p);
    }
    return p;
  }

  // Probability (0..1) that a player rated `a` beats one rated `b`.
  function expectedScore(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  function kFactor(p) {
    return games(p) < PROVISIONAL_GAMES ? K_PROVISIONAL : K_STANDARD;
  }

  // Record a finished game. `result` is 'A' (nameA won), 'B' (nameB won) or 'draw'.
  // Returns { a, b } with before/after ratings, or null if the game is not rated
  // (an empty name, or both sides using the same name).
  function recordGame(store, nameA, nameB, result) {
    if (!nameKey(nameA) || !nameKey(nameB) || nameKey(nameA) === nameKey(nameB)) return null;
    if (result !== 'A' && result !== 'B' && result !== 'draw') return null;
    const a = getOrCreate(store, nameA);
    const b = getOrCreate(store, nameB);
    const scoreA = result === 'A' ? 1 : result === 'B' ? 0 : 0.5;
    const ea = expectedScore(a.rating, b.rating);
    const ka = kFactor(a);
    const kb = kFactor(b);
    const before = { a: a.rating, b: b.rating };
    a.rating = Math.round(a.rating + ka * (scoreA - ea));
    b.rating = Math.round(b.rating + kb * ((1 - scoreA) - (1 - ea)));
    if (result === 'A') { a.wins += 1; b.losses += 1; }
    else if (result === 'B') { b.wins += 1; a.losses += 1; }
    else { a.draws += 1; b.draws += 1; }
    return { a: { name: a.name, before: before.a, after: a.rating }, b: { name: b.name, before: before.b, after: b.rating } };
  }

  // Players ranked by rating, then wins, then name.
  function ladder(store) {
    return store.players.slice().sort((x, y) =>
      y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  global.Players = {
    START_RATING, MAX_NAME, cleanName, nameKey, emptyStore, sanitize,
    findPlayer, expectedScore, recordGame, ladder, games,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.Players;
})(typeof window !== 'undefined' ? window : globalThis);
