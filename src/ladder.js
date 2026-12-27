// Player names, per-player stats and Elo ranking. Pure logic plus localStorage; no DOM.
// Exposed on window.Ladder (and module.exports for node checks).
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(raw, fallback) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim();
    return name || fallback;
  }

  function sameName(a, b) {
    return a.toLowerCase() === b.toLowerCase();
  }

  function expectedScore(ratingA, ratingB) {
    return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  }

  function findPlayer(players, name) {
    return players.find((p) => sameName(p.name, name));
  }

  function ensure(players, name) {
    let p = findPlayer(players, name);
    if (!p) {
      p = { name, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
      players.push(p);
    }
    return p;
  }

  // Returns a new players array with the result applied. scoreA: 1 = A wins, 0.5 = draw, 0 = B wins.
  function applyResult(players, nameA, nameB, scoreA) {
    if (sameName(nameA, nameB)) return players;
    const next = players.map((p) => ({ ...p }));
    const a = ensure(next, nameA);
    const b = ensure(next, nameB);
    const ea = expectedScore(a.rating, b.rating);
    a.rating = Math.round(a.rating + K * (scoreA - ea));
    b.rating = Math.round(b.rating + K * ((1 - scoreA) - (1 - ea)));
    if (scoreA === 1) { a.wins++; b.losses++; }
    else if (scoreA === 0) { b.wins++; a.losses++; }
    else { a.draws++; b.draws++; }
    return next;
  }

  function ranking(players) {
    return players.slice().sort((x, y) =>
      y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function valid(p) {
    return p && typeof p.name === 'string' && p.name.trim() !== '' &&
      ['rating', 'wins', 'losses', 'draws'].every((f) => Number.isFinite(p[f]));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (!Array.isArray(data)) return [];
      const out = [];
      data.filter(valid).forEach((p) => {
        const name = p.name.replace(/\s+/g, ' ').trim(); // not clamped: computer names exceed MAX_NAME
        if (name && !findPlayer(out, name)) {
          out.push({ name, rating: p.rating, wins: p.wins, losses: p.losses, draws: p.draws });
        }
      });
      return out;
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

  const NAMES_KEY = 'rabbitvscarrot:names';

  function loadNames() {
    try {
      const n = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { rabbit: cleanName(n.rabbit, 'Rabbit'), carrot: cleanName(n.carrot, 'Carrot') };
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

  let players = [];

  function init() {
    players = load();
  }

  // winner: 'R', 'C' or anything else for a draw. Returns false if the match isn't rated.
  function record(rabbitName, carrotName, winner) {
    if (sameName(rabbitName, carrotName)) return false;
    players = applyResult(players, rabbitName, carrotName, winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5);
    save(players);
    return true;
  }

  function list() {
    return ranking(players);
  }

  function clear() {
    players = [];
    save(players);
  }

  const api = { cleanName, expectedScore, applyResult, ranking, init, record, loadNames, saveNames, list, clear, START_RATING, K, MAX_NAME };
  global.Ladder = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
