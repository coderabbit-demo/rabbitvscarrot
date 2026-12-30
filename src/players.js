// Player names, per-player stats and Elo ranking. Pure logic plus localStorage; no DOM access.
// Exposed on window.Players.
(function (global) {
  const KEY = 'rabbitvscarrot:players';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;
  const DEFAULT_NAMES = { R: 'Rabbit', C: 'Carrot' };

  function cleanName(name, fallback) {
    const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return s || fallback;
  }

  // Players are keyed case-insensitively so "Bob" and "bob" share one record.
  function keyOf(name) {
    return cleanName(name, '').toLowerCase();
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // Returns new ratings. score is 1 if A won, 0 if B won, 0.5 for a draw.
  function eloUpdate(ratingA, ratingB, score) {
    const ea = expected(ratingA, ratingB);
    return {
      a: Math.round(ratingA + K * (score - ea)),
      b: Math.round(ratingB + K * ((1 - score) - (1 - ea))),
    };
  }

  function blank(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  // Prototype-free so names like 'constructor' or '__proto__' are ordinary keys.
  function empty() {
    return Object.create(null);
  }

  function sanitize(raw) {
    const out = empty();
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((k) => {
      const p = raw[k];
      if (!p || typeof p !== 'object') return;
      const num = (v, d) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
      out[k] = {
        name: cleanName(p.name, k),
        elo: Number.isFinite(p.elo) ? Math.round(p.elo) : START_ELO,
        wins: num(p.wins, 0), losses: num(p.losses, 0), draws: num(p.draws, 0),
      };
    });
    return out;
  }

  // Pure: returns a new table with the result of one game applied.
  // winner is 'R', 'C' or null (draw). Playing yourself is ignored.
  function applyResult(table, rabbitName, carrotName, winner) {
    const rn = cleanName(rabbitName, DEFAULT_NAMES.R);
    const cn = cleanName(carrotName, DEFAULT_NAMES.C);
    const rk = keyOf(rn);
    const ck = keyOf(cn);
    if (rk === ck) return table;
    const next = Object.assign(empty(), table);
    const r = { ...(next[rk] || blank(rn)) };
    const c = { ...(next[ck] || blank(cn)) };
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const elo = eloUpdate(r.elo, c.elo, score);
    r.elo = elo.a;
    c.elo = elo.b;
    if (winner === 'R') { r.wins += 1; c.losses += 1; }
    else if (winner === 'C') { c.wins += 1; r.losses += 1; }
    else { r.draws += 1; c.draws += 1; }
    next[rk] = r;
    next[ck] = c;
    return next;
  }

  // Ranked ladder: highest Elo first, then more wins, then name.
  function ranking(table) {
    return Object.keys(table).map((k) => table[k]).sort((a, b) =>
      b.elo - a.elo || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  function games(p) {
    return p.wins + p.losses + p.draws;
  }

  function load() {
    try {
      return sanitize(JSON.parse(global.localStorage.getItem(KEY)));
    } catch (e) {
      return empty();
    }
  }

  function save(table) {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(table));
    } catch (e) { /* storage unavailable: ladder lasts for this page view only */ }
  }

  function loadNames() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(NAMES_KEY)) || {};
      return { R: cleanName(raw.R, DEFAULT_NAMES.R), C: cleanName(raw.C, DEFAULT_NAMES.C) };
    } catch (e) {
      return { ...DEFAULT_NAMES };
    }
  }

  function saveNames(names) {
    try {
      global.localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) { /* storage unavailable: ignore */ }
  }

  global.Players = {
    START_ELO, MAX_NAME, DEFAULT_NAMES,
    empty, cleanName, keyOf, eloUpdate, applyResult, ranking, games,
    load, save, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
