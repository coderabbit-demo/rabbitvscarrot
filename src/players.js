// Player names, per-player stats and Elo ranking. Exposed on window.Players.
// Pure logic (no DOM) except for the storage helpers, which are wrapped in try/catch.
(function (global) {
  const STORE_KEY = 'rvc.players';
  const NAMES_KEY = 'rvc.names';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name, fallback) {
    const trimmed = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();
    return trimmed || fallback;
  }

  function keyOf(name) {
    return name.toLowerCase();
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  function newPlayer(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  function num(v, fallback) {
    return typeof v === 'number' && isFinite(v) ? v : fallback;
  }

  // Sanitise whatever came out of storage into a clean { key: player } map.
  function sanitize(raw) {
    const out = Object.create(null);
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((k) => {
      const p = raw[k];
      if (!p || typeof p !== 'object' || typeof p.name !== 'string') return;
      const name = cleanName(p.name, '');
      if (!name) return;
      out[keyOf(name)] = {
        name,
        elo: num(p.elo, START_ELO),
        wins: Math.max(0, Math.floor(num(p.wins, 0))),
        losses: Math.max(0, Math.floor(num(p.losses, 0))),
        draws: Math.max(0, Math.floor(num(p.draws, 0))),
      };
    });
    return out;
  }

  // Apply one finished game to `players` (mutates). winner: 'R', 'C' or null for a draw.
  // Returns false (and changes nothing) if both sides are the same player.
  function applyResult(players, rabbitName, carrotName, winner) {
    const rn = cleanName(rabbitName, 'Rabbit');
    const cn = cleanName(carrotName, 'Carrot');
    if (keyOf(rn) === keyOf(cn)) return false;
    const r = players[keyOf(rn)] || (players[keyOf(rn)] = newPlayer(rn));
    const c = players[keyOf(cn)] || (players[keyOf(cn)] = newPlayer(cn));
    const rScore = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const rExp = expected(r.elo, c.elo);
    const delta = K * (rScore - rExp);
    r.elo += delta;
    c.elo -= delta;
    if (winner === 'R') { r.wins++; c.losses++; }
    else if (winner === 'C') { c.wins++; r.losses++; }
    else { r.draws++; c.draws++; }
    return true;
  }

  // Ranked list: Elo desc, then wins desc, then name.
  function ladder(players) {
    return Object.keys(players).map((k) => players[k]).sort((a, b) =>
      Math.round(b.elo) - Math.round(a.elo) || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  let players = sanitize(readJson(STORE_KEY));

  function readJson(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (e) {
      return null;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // storage unavailable; data lasts for this page view only
    }
  }

  function loadNames() {
    const raw = readJson(NAMES_KEY) || {};
    return { rabbit: cleanName(raw.rabbit, 'Rabbit'), carrot: cleanName(raw.carrot, 'Carrot') };
  }

  function saveNames(names) {
    writeJson(NAMES_KEY, names);
  }

  function record(rabbitName, carrotName, winner) {
    const ok = applyResult(players, rabbitName, carrotName, winner);
    if (ok) writeJson(STORE_KEY, players);
    return ok;
  }

  function list() {
    return ladder(players);
  }

  function clear() {
    players = Object.create(null);
    writeJson(STORE_KEY, players);
  }

  global.Players = {
    START_ELO, K, MAX_NAME,
    cleanName, expected, sanitize, applyResult, ladder,
    loadNames, saveNames, record, list, clear,
  };
})(typeof window !== 'undefined' ? window : globalThis);
