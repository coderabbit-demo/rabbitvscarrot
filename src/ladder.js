// Player names, per-player stats and Elo ranking. Pure logic plus localStorage; DOM rendering is in ui.js.
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_ELO = 1000;
  const K_FACTOR = 32;
  const MAX_NAME = 16;
  const DEFAULT_NAMES = { R: 'Rabbit', C: 'Carrot' };

  function cleanName(raw, fallback) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return name || fallback;
  }

  // Players are keyed case-insensitively, with a prefix so keys like "__proto__" are harmless.
  function keyOf(name) {
    return 'p:' + name.toLowerCase();
  }

  // Expected score of a player rated `a` against a player rated `b`.
  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // Returns new ratings for a game. `score` is player A's result: 1 win, 0.5 draw, 0 loss.
  function eloUpdate(ratingA, ratingB, score) {
    const ea = expected(ratingA, ratingB);
    return {
      a: Math.round(ratingA + K_FACTOR * (score - ea)),
      b: Math.round(ratingB + K_FACTOR * ((1 - score) - (1 - ea))),
    };
  }

  function blank(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  function num(v, fallback) {
    return typeof v === 'number' && isFinite(v) ? v : fallback;
  }

  function sanitize(data) {
    const players = {};
    if (data && typeof data === 'object' && data.players && typeof data.players === 'object') {
      Object.keys(data.players).forEach((k) => {
        const p = data.players[k];
        if (!p || typeof p !== 'object') return;
        const name = cleanName(p.name, '');
        if (!name) return;
        players[keyOf(name)] = {
          name,
          elo: Math.round(num(p.elo, START_ELO)),
          wins: Math.max(0, Math.floor(num(p.wins, 0))),
          losses: Math.max(0, Math.floor(num(p.losses, 0))),
          draws: Math.max(0, Math.floor(num(p.draws, 0))),
        };
      });
    }
    return { players };
  }

  function load() {
    try {
      return sanitize(JSON.parse(global.localStorage.getItem(KEY)));
    } catch (e) {
      return { players: {} };
    }
  }

  function save(data) {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  function loadNames() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(NAMES_KEY)) || {};
      return {
        R: cleanName(raw.R, DEFAULT_NAMES.R),
        C: cleanName(raw.C, DEFAULT_NAMES.C),
      };
    } catch (e) {
      return { ...DEFAULT_NAMES };
    }
  }

  function saveNames(names) {
    try {
      global.localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) {
      // ignore: names last for this page view only
    }
  }

  let data = load();

  function getOrCreate(name) {
    const k = keyOf(name);
    if (!data.players[k]) data.players[k] = blank(name);
    return data.players[k];
  }

  // Record a finished game. `winner` is 'R', 'C' or null for a draw.
  // Returns null (and records nothing) if both sides use the same name.
  function record(rabbitName, carrotName, winner) {
    const rn = cleanName(rabbitName, DEFAULT_NAMES.R);
    const cn = cleanName(carrotName, DEFAULT_NAMES.C);
    if (keyOf(rn) === keyOf(cn)) return null;
    const r = getOrCreate(rn);
    const c = getOrCreate(cn);
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const next = eloUpdate(r.elo, c.elo, score);
    r.elo = next.a;
    c.elo = next.b;
    if (score === 1) { r.wins++; c.losses++; }
    else if (score === 0) { c.wins++; r.losses++; }
    else { r.draws++; c.draws++; }
    save(data);
    return { rabbit: { ...r }, carrot: { ...c } };
  }

  // Players sorted by Elo (then wins, then name), with a 1-based rank.
  function ranking() {
    return Object.keys(data.players)
      .map((k) => data.players[k])
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins || a.name.localeCompare(b.name))
      .map((p, i) => ({ ...p, rank: i + 1, games: p.wins + p.losses + p.draws }));
  }

  function clear() {
    data = { players: {} };
    save(data);
  }

  global.Ladder = {
    START_ELO, MAX_NAME, DEFAULT_NAMES,
    cleanName, expected, eloUpdate, record, ranking, clear, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
