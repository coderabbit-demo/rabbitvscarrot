// Player names, per-player stats and an Elo ranked ladder.
// The rating maths and table updates are pure (no DOM); only load/save touch localStorage.
(function (global) {
  const KEY = 'rabbitvscarrot:players';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;
  // Computer opponents have fixed ratings: they anchor the ladder but never move.
  const BOTS = { easy: 800, medium: 1000, hard: 1400 };
  const DEFAULT_NAMES = { R: 'Rabbit', C: 'Carrot' };

  function cleanName(name, fallback) {
    const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return s || fallback;
  }

  // Prototype-free so a name like "constructor" is just a key, not an inherited property.
  function newTable() {
    return Object.create(null);
  }

  function keyOf(name) {
    return name.toLowerCase();
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // score: 1 win, 0.5 draw, 0 loss. Returns the new rating.
  function nextRating(rating, opponent, score) {
    return Math.round(rating + K * (score - expected(rating, opponent)));
  }

  function blank(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0, games: 0 };
  }

  function entry(table, name) {
    const k = keyOf(name);
    if (!table[k]) table[k] = blank(name);
    table[k].name = name; // remember the latest capitalisation
    return table[k];
  }

  // Record one finished game. `winner` is 'R', 'C' or null (draw).
  // `botLevel` is set when the carrot was the computer: only the human's stats and rating change.
  function recordGame(table, rabbitName, carrotName, winner, botLevel) {
    const rabbit = entry(table, rabbitName);
    const carrot = botLevel ? null : entry(table, carrotName);
    const carrotRating = botLevel ? BOTS[botLevel] || START_RATING : carrot.rating;
    const rabbitScore = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const rabbitBefore = rabbit.rating;
    const carrotBefore = carrotRating;

    rabbit.rating = nextRating(rabbitBefore, carrotBefore, rabbitScore);
    if (carrot) carrot.rating = nextRating(carrotBefore, rabbitBefore, 1 - rabbitScore);

    [[rabbit, rabbitScore], [carrot, 1 - rabbitScore]].forEach(([p, score]) => {
      if (!p) return;
      p.games += 1;
      if (score === 1) p.wins += 1;
      else if (score === 0) p.losses += 1;
      else p.draws += 1;
    });
    return table;
  }

  function ranked(table) {
    return Object.keys(table)
      .map((k) => table[k])
      .sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  function sanitise(raw) {
    const table = newTable();
    if (!raw || typeof raw !== 'object') return table;
    Object.keys(raw).forEach((k) => {
      const p = raw[k];
      if (!p || typeof p.name !== 'string') return;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      const name = cleanName(p.name, 'Player');
      table[keyOf(name)] = {
        name,
        rating: num(p.rating, START_RATING),
        wins: num(p.wins, 0),
        losses: num(p.losses, 0),
        draws: num(p.draws, 0),
        games: num(p.games, 0),
      };
    });
    return table;
  }

  function load() {
    try {
      return sanitise(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return newTable();
    }
  }

  function save(table) {
    try {
      localStorage.setItem(KEY, JSON.stringify(table));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  function loadNames() {
    try {
      const raw = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { R: cleanName(raw.R, DEFAULT_NAMES.R), C: cleanName(raw.C, DEFAULT_NAMES.C) };
    } catch (e) {
      return { ...DEFAULT_NAMES };
    }
  }

  function saveNames(names) {
    try {
      localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) {
      // ignore
    }
  }

  global.Players = {
    START_RATING, K, BOTS, DEFAULT_NAMES,
    newTable, cleanName, expected, nextRating, recordGame, ranked, sanitise,
    load, save, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
