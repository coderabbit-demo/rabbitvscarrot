// Player names, per-player stats and Elo ranking. Pure logic apart from localStorage; no DOM.
// Exposed on window.Players.
(function (global) {
  const KEY = 'rvc.players';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;
  // Fixed ratings for computer opponents; the computer itself is never ranked.
  const BOT_RATINGS = { easy: 800, medium: 1000, hard: 1400 };

  let players = load();

  function load() {
    try {
      const data = JSON.parse(global.localStorage.getItem(KEY));
      const out = Object.create(null); // prototype-free so a name like "__proto__" is an ordinary key
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        Object.keys(data).forEach((k) => { out[k] = data[k]; });
      }
      return out;
    } catch (e) {
      return Object.create(null);
    }
  }

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(players));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  function cleanName(name) {
    return String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  }

  function keyOf(name) {
    return cleanName(name).toLowerCase();
  }

  function expectedScore(rating, opponentRating) {
    return 1 / (1 + Math.pow(10, (opponentRating - rating) / 400));
  }

  // New rating after a game. score: 1 win, 0.5 draw, 0 loss.
  function nextRating(rating, opponentRating, score) {
    return Math.round(rating + K * (score - expectedScore(rating, opponentRating)));
  }

  // Re-read storage before each change so records saved by other tabs are kept.
  // (localStorage has no locking, so this narrows the race window rather than closing it.)
  function refresh() {
    try {
      if (global.localStorage.getItem(KEY) !== null) players = load();
    } catch (e) {
      // keep the in-memory ladder
    }
  }

  function entry(name) {
    const clean = cleanName(name);
    const key = clean.toLowerCase();
    if (!(key in players)) {
      players[key] = { name: clean, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
    }
    return players[key];
  }

  function tally(p, score) {
    if (score === 1) p.wins += 1;
    else if (score === 0) p.losses += 1;
    else p.draws += 1;
  }

  // Two named humans. winner: 'R', 'C' or null (draw). Blank or identical names are not ranked.
  function recordMatch(rabbitName, carrotName, winner) {
    const a = cleanName(rabbitName);
    const b = cleanName(carrotName);
    if (!a || !b || keyOf(a) === keyOf(b)) return false;
    refresh();
    const pa = entry(a);
    const pb = entry(b);
    const sa = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const ra = pa.rating;
    const rb = pb.rating;
    pa.rating = nextRating(ra, rb, sa);
    pb.rating = nextRating(rb, ra, 1 - sa);
    tally(pa, sa);
    tally(pb, 1 - sa);
    save();
    return true;
  }

  // A named human against the computer. score is from the human's point of view.
  function recordVsComputer(name, level, score) {
    const n = cleanName(name);
    if (!n || !BOT_RATINGS[level]) return false;
    refresh();
    const p = entry(n);
    p.rating = nextRating(p.rating, BOT_RATINGS[level], score);
    tally(p, score);
    save();
    return true;
  }

  function ladder() {
    refresh();
    return Object.keys(players)
      .map((k) => ({ ...players[k] }))
      .sort((x, y) => y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function clear() {
    players = Object.create(null);
    save();
  }

  global.Players = {
    START_RATING, BOT_RATINGS, cleanName, expectedScore, nextRating,
    recordMatch, recordVsComputer, ladder, clear,
    loadNames() {
      try {
        const v = JSON.parse(global.localStorage.getItem(KEY + '.names'));
        return { rabbit: cleanName(v && v.rabbit), carrot: cleanName(v && v.carrot) };
      } catch (e) {
        return { rabbit: '', carrot: '' };
      }
    },
    saveNames(names) {
      try {
        global.localStorage.setItem(KEY + '.names', JSON.stringify(names));
      } catch (e) {
        // ignore
      }
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
