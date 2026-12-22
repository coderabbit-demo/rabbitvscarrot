// Player names, per-player stats and Elo ranking. No DOM access lives here.
// Exposed on window.Players; state is kept in localStorage (wrapped in try/catch).
(function (global) {
  const KEY = 'rabbitvscarrot:players';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_RATING = 1000;
  const K_FACTOR = 32;
  const MAX_NAME = 16;
  const MAX_PLAYERS = 200;

  function tidy(raw) {
    return String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();
  }

  // Cleans a human-entered name. "CPU (...)" is reserved for the computer opponents.
  function cleanName(raw, fallback) {
    const name = tidy(raw);
    if (!name || /^cpu\s*\(/i.test(name)) return fallback;
    return name;
  }

  function keyOf(name) {
    return name.toLowerCase();
  }

  // Expected score of a player rated `a` against one rated `b`.
  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  function newPlayer(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
  }

  function sanitize(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const p of list) {
      if (!p || typeof p.name !== 'string') continue;
      const name = tidy(p.name); // stored names may be computer players
      const key = keyOf(name);
      if (!name || seen.has(key)) continue;
      seen.add(key);
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      out.push({
        name,
        rating: num(p.rating, START_RATING),
        wins: Math.max(0, num(p.wins, 0)),
        losses: Math.max(0, num(p.losses, 0)),
        draws: Math.max(0, num(p.draws, 0)),
      });
    }
    return out; // never truncate on load; recordGame trims to MAX_PLAYERS
  }

  function games(p) {
    return p.wins + p.losses + p.draws;
  }

  function find(players, name) {
    const key = keyOf(name);
    return players.find((p) => keyOf(p.name) === key);
  }

  // Records one finished game. `winner` is 'a', 'b' or null for a draw.
  // Mutates and returns { players, a, b } where a and b are the two player records.
  // The same name on both sides is ignored (no self-play rating farming).
  function recordGame(players, nameA, nameB, winner) {
    if (keyOf(nameA) === keyOf(nameB)) return null;
    let a = find(players, nameA);
    let b = find(players, nameB);
    if (!a) { a = newPlayer(nameA); players.push(a); }
    if (!b) { b = newPlayer(nameB); players.push(b); }
    const scoreA = winner === 'a' ? 1 : winner === 'b' ? 0 : 0.5;
    const ea = expected(a.rating, b.rating);
    const deltaA = Math.round(K_FACTOR * (scoreA - ea));
    a.rating += deltaA;
    b.rating -= deltaA; // zero-sum
    if (winner === 'a') { a.wins += 1; b.losses += 1; }
    else if (winner === 'b') { b.wins += 1; a.losses += 1; }
    else { a.draws += 1; b.draws += 1; }
    // Keep the list within MAX_PLAYERS (so every saved player reloads): evict the
    // lowest-rated other players, least experienced first.
    while (players.length > MAX_PLAYERS) {
      let worst = -1;
      players.forEach((p, i) => {
        if (p === a || p === b) return;
        const w = worst < 0 ? null : players[worst];
        if (!w || p.rating < w.rating || (p.rating === w.rating && games(p) < games(w))) worst = i;
      });
      if (worst < 0) break;
      players.splice(worst, 1);
    }
    return { players, a, b, deltaA };
  }

  // Players ordered by rating, then wins, then name. Ranks are 1-based and tied
  // players (same rating and record) share a rank.
  function ranked(players) {
    const sorted = players.slice().sort((x, y) =>
      y.rating - x.rating || y.wins - x.wins || x.losses - y.losses || y.draws - x.draws || x.name.localeCompare(y.name));
    let rank = 0;
    return sorted.map((p, i) => {
      const prev = sorted[i - 1];
      if (!prev || prev.rating !== p.rating || prev.wins !== p.wins ||
          prev.losses !== p.losses || prev.draws !== p.draws) rank = i + 1;
      return { ...p, rank };
    });
  }

  function load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return [];
    }
  }

  function save(players) {
    try {
      localStorage.setItem(KEY, JSON.stringify(players));
    } catch (e) {
      // storage unavailable; ratings last for this page view only
    }
  }

  function loadNames() {
    try {
      const raw = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { rabbit: cleanName(raw.rabbit, 'Rabbit'), carrot: cleanName(raw.carrot, 'Carrot') };
    } catch (e) {
      return { rabbit: 'Rabbit', carrot: 'Carrot' };
    }
  }

  function saveNames(names) {
    try {
      localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) {
      // storage unavailable; names last for this page view only
    }
  }

  global.Players = {
    START_RATING, MAX_NAME, cleanName, expected, recordGame, ranked, sanitize,
    load, save, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
