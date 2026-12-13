// Player names, per-player stats and Elo ranking. Pure logic plus localStorage; no DOM access.
// Exposed on window.Ladder.
(function (global) {
  const KEY = 'rvc.ladder';
  const NAMES_KEY = 'rvc.names';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name, fallback) {
    const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return s || fallback;
  }

  // Lookup key: names are case-insensitive.
  function keyOf(name) {
    return name.toLowerCase();
  }

  // Dictionaries have no prototype so names like "constructor" or "__proto__" are ordinary keys.
  function dict() {
    return Object.create(null);
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // New ratings for two players. score is 1 (a wins), 0 (b wins) or 0.5 (draw).
  function eloUpdate(ra, rb, score) {
    const ea = expected(ra, rb);
    return {
      a: Math.round(ra + K * (score - ea)),
      b: Math.round(rb + K * ((1 - score) - (1 - ea))),
    };
  }

  function newPlayer(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  // Applies one finished game to `players` (an object keyed by lowercase name), in place.
  // winner is 'R', 'C' or null for a draw. Returns false if the game is not rated.
  function applyResult(players, rabbitName, carrotName, winner) {
    if (keyOf(rabbitName) === keyOf(carrotName)) return false; // playing yourself earns nothing
    const r = players[keyOf(rabbitName)] || (players[keyOf(rabbitName)] = newPlayer(rabbitName));
    const c = players[keyOf(carrotName)] || (players[keyOf(carrotName)] = newPlayer(carrotName));
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const next = eloUpdate(r.elo, c.elo, score);
    r.elo = next.a;
    c.elo = next.b;
    if (winner === 'R') { r.wins++; c.losses++; }
    else if (winner === 'C') { c.wins++; r.losses++; }
    else { r.draws++; c.draws++; }
    return true;
  }

  // Players sorted by Elo (then wins, then name), with a 1-based rank.
  function ranked(players) {
    return Object.keys(players).map((k) => players[k])
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins || a.name.localeCompare(b.name))
      .map((p, i) => ({ ...p, rank: i + 1 }));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const out = dict();
        Object.keys(data).forEach((k) => {
          const p = data[k];
          if (p && typeof p.name === 'string' && Number.isFinite(p.elo)) {
            out[k] = { name: p.name, elo: p.elo, wins: p.wins | 0, losses: p.losses | 0, draws: p.draws | 0 };
          }
        });
        return out;
      }
    } catch (e) { /* ignore corrupt or unavailable storage */ }
    return dict();
  }

  function save(players) {
    try {
      localStorage.setItem(KEY, JSON.stringify(players));
    } catch (e) { /* storage unavailable; ladder lasts for this page view only */ }
  }

  function loadNames() {
    try {
      const n = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { R: cleanName(n.R, 'Rabbit'), C: cleanName(n.C, 'Carrot') };
    } catch (e) {
      return { R: 'Rabbit', C: 'Carrot' };
    }
  }

  function saveNames(names) {
    try {
      localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) { /* ignore */ }
  }

  let players = load();

  function record(rabbitName, carrotName, winner) {
    players = load(); // apply to the latest saved state so other tabs' games are not lost
    const ok = applyResult(players, rabbitName, carrotName, winner);
    if (ok) save(players);
    return ok;
  }

  function standings() {
    players = load();
    return ranked(players);
  }

  function clear() {
    players = dict();
    save(players);
  }

  global.Ladder = {
    START_ELO, cleanName, expected, eloUpdate, applyResult, ranked,
    record, standings, clear, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
