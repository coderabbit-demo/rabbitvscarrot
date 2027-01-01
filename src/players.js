// Player names, per-player stats and Elo ranking. Pure logic plus localStorage; DOM rendering lives in ui.js.
(function (global) {
  const KEY = 'rabbitvscarrot:players';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name, fallback) {
    const n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return n || fallback;
  }

  function keyOf(name) {
    return name.toLowerCase();
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // score is 1 if `a` won, 0 if `a` lost, 0.5 for a draw. Returns new ratings.
  function eloUpdate(a, b, score) {
    const ea = expected(a, b);
    return {
      a: Math.round(a + K * (score - ea)),
      b: Math.round(b + K * ((1 - score) - (1 - ea))),
    };
  }

  function blank(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  // Apply one finished game to a players table (mutates and returns it).
  // winner is 'R', 'C' or null for a draw.
  function applyResult(table, rabbitName, carrotName, winner) {
    const rk = keyOf(rabbitName);
    const ck = keyOf(carrotName);
    if (rk === ck) return table; // same name on both sides: not a ranked game
    const r = table[rk] || (table[rk] = blank(rabbitName));
    const c = table[ck] || (table[ck] = blank(carrotName));
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const next = eloUpdate(r.elo, c.elo, score);
    r.elo = next.a;
    c.elo = next.b;
    if (winner === 'R') { r.wins++; c.losses++; }
    else if (winner === 'C') { c.wins++; r.losses++; }
    else { r.draws++; c.draws++; }
    return table;
  }

  function ranked(table) {
    return Object.keys(table)
      .map((k) => table[k])
      .sort((x, y) => y.elo - x.elo || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable: session only */ }
  }

  function load() {
    try {
      const data = JSON.parse(safeGet(KEY));
      if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
      const out = {};
      Object.keys(data).forEach((k) => {
        const p = data[k];
        if (p && typeof p.name === 'string' && Number.isFinite(p.elo)) {
          out[k] = {
            name: cleanName(p.name, 'Player'),
            elo: p.elo,
            wins: p.wins | 0,
            losses: p.losses | 0,
            draws: p.draws | 0,
          };
        }
      });
      return out;
    } catch (e) {
      return {};
    }
  }

  let table = load();

  function record(rabbitName, carrotName, winner) {
    applyResult(table, rabbitName, carrotName, winner);
    safeSet(KEY, JSON.stringify(table));
  }

  function clear() {
    table = {};
    safeSet(KEY, JSON.stringify(table));
  }

  function loadNames() {
    try {
      const n = JSON.parse(safeGet(NAMES_KEY)) || {};
      return { rabbit: cleanName(n.rabbit, 'Rabbit'), carrot: cleanName(n.carrot, 'Carrot') };
    } catch (e) {
      return { rabbit: 'Rabbit', carrot: 'Carrot' };
    }
  }

  function saveNames(names) {
    safeSet(NAMES_KEY, JSON.stringify(names));
  }

  global.Players = {
    START_ELO, cleanName, expected, eloUpdate, applyResult, ranked,
    record, clear, loadNames, saveNames,
    standings: () => ranked(table),
  };
})(typeof window !== 'undefined' ? window : globalThis);
