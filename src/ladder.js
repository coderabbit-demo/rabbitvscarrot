// Player names, per-player stats and Elo ranking. Pure logic (no DOM); persisted in localStorage.
// Exposed on window.Ladder (or globalThis in node).
(function (global) {
  const KEY = 'rvc.ladder';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;
  // Fixed ratings for computer opponents; the computer itself never appears on the ladder.
  const COMPUTER_ELO = { easy: 800, medium: 1000, hard: 1400 };

  function cleanName(name) {
    return String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  }

  function keyOf(name) {
    return cleanName(name).toLowerCase();
  }

  function newPlayer(name) {
    return { name: cleanName(name), elo: START_ELO, wins: 0, losses: 0, draws: 0 };
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // Elo change for a player rated `elo` against `opp`; score is 1 win, 0.5 draw, 0 loss.
  function delta(elo, opp, score) {
    return Math.round(K * (score - expected(elo, opp)));
  }

  function tally(p, score) {
    if (score === 1) p.wins += 1;
    else if (score === 0) p.losses += 1;
    else p.draws += 1;
  }

  // players: { [lowercased name]: player }. Mutates and returns it.
  // Human vs human: both are rated. winner is 'R', 'C' or null (draw).
  function recordGame(players, rabbitName, carrotName, winner) {
    const rn = cleanName(rabbitName), cn = cleanName(carrotName);
    if (!rn || !cn || keyOf(rn) === keyOf(cn)) return players;
    const r = players[keyOf(rn)] || (players[keyOf(rn)] = newPlayer(rn));
    const c = players[keyOf(cn)] || (players[keyOf(cn)] = newPlayer(cn));
    const rs = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const dr = delta(r.elo, c.elo, rs);
    const dc = delta(c.elo, r.elo, 1 - rs);
    r.elo += dr;
    c.elo += dc;
    tally(r, rs);
    tally(c, 1 - rs);
    return players;
  }

  // The human rabbit against a computer level. Only the human is rated.
  function recordVsComputer(players, rabbitName, level, winner) {
    const rn = cleanName(rabbitName);
    if (!rn || !(level in COMPUTER_ELO)) return players;
    const r = players[keyOf(rn)] || (players[keyOf(rn)] = newPlayer(rn));
    const rs = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    r.elo += delta(r.elo, COMPUTER_ELO[level], rs);
    tally(r, rs);
    return players;
  }

  // Ranked list: highest Elo first, then more wins, then name.
  function ranking(players) {
    return Object.keys(players).map((k) => players[k]).sort((a, b) =>
      b.elo - a.elo || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (data && typeof data === 'object' && !Array.isArray(data)) return sanitize(data);
    } catch (e) { /* fall through */ }
    return {};
  }

  function sanitize(data) {
    const out = {};
    Object.keys(data).forEach((k) => {
      const p = data[k];
      const name = p && cleanName(p.name);
      if (!name) return;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      out[keyOf(name)] = {
        name, elo: num(p.elo, START_ELO),
        wins: Math.max(0, num(p.wins, 0)), losses: Math.max(0, num(p.losses, 0)), draws: Math.max(0, num(p.draws, 0)),
      };
    });
    return out;
  }

  function save(players) {
    try {
      localStorage.setItem(KEY, JSON.stringify(players));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  function loadNames() {
    try {
      const n = JSON.parse(localStorage.getItem(KEY + '.names'));
      if (n) return { rabbit: cleanName(n.rabbit), carrot: cleanName(n.carrot) };
    } catch (e) { /* fall through */ }
    return { rabbit: '', carrot: '' };
  }

  function saveNames(names) {
    try {
      localStorage.setItem(KEY + '.names', JSON.stringify(names));
    } catch (e) { /* ignore */ }
  }

  global.Ladder = {
    START_ELO, COMPUTER_ELO, cleanName, expected, delta,
    recordGame, recordVsComputer, ranking, load, save, loadNames, saveNames,
  };
})(typeof window !== 'undefined' ? window : globalThis);
