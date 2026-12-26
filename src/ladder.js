// Player names, per-player stats and Elo ranking. The rating maths is pure (no DOM);
// load/save/render at the bottom touch localStorage and the page.
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_ELO = 1000;
  const K = 32;
  const MAX_NAME = 16;
  const DEFAULT_NAMES = { R: 'Rabbit', C: 'Carrot' };

  function cleanName(raw, fallback) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return name || fallback;
  }

  // Names are matched case-insensitively so "Bob" and "bob" share one profile.
  function idFor(name) {
    return name.toLowerCase();
  }

  function expectedScore(ratingA, ratingB) {
    return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  }

  function blank(name) {
    return { name, elo: START_ELO, wins: 0, losses: 0, draws: 0, games: 0 };
  }

  // result: 'A' (first player won), 'B' (second player won) or 'draw'.
  // Returns a new ladder object; the input is not mutated.
  function applyResult(ladder, nameA, nameB, result) {
    const idA = idFor(nameA);
    const idB = idFor(nameB);
    if (idA === idB) return ladder; // playing yourself has no rating effect
    const a = { ...(ladder[idA] || blank(nameA)) };
    const b = { ...(ladder[idB] || blank(nameB)) };
    const scoreA = result === 'A' ? 1 : result === 'B' ? 0 : 0.5;
    const eA = expectedScore(a.elo, b.elo);
    const eB = 1 - eA;
    a.elo = Math.round(a.elo + K * (scoreA - eA));
    b.elo = Math.round(b.elo + K * ((1 - scoreA) - eB));
    a.name = nameA;
    b.name = nameB;
    a.games += 1;
    b.games += 1;
    if (result === 'A') { a.wins += 1; b.losses += 1; }
    else if (result === 'B') { b.wins += 1; a.losses += 1; }
    else { a.draws += 1; b.draws += 1; }
    return { ...ladder, [idA]: a, [idB]: b };
  }

  function ranked(ladder) {
    return Object.keys(ladder)
      .map((id) => ladder[id])
      .sort((x, y) => y.elo - x.elo || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function sanitize(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((id) => {
      const p = raw[id];
      if (!p || typeof p.name !== 'string' || !Number.isFinite(p.elo)) return;
      const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
      out[id] = { name: p.name.slice(0, MAX_NAME), elo: Math.round(p.elo), wins: n(p.wins), losses: n(p.losses), draws: n(p.draws), games: n(p.games) };
    });
    return out;
  }

  function load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return {};
    }
  }

  function save(ladder) {
    try {
      localStorage.setItem(KEY, JSON.stringify(ladder));
    } catch (e) {
      // storage unavailable; ratings last for this page view only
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

  let ladder = load();

  // winner: 'R', 'C' or null (draw). Returns nothing; persists and re-renders.
  function record(nameR, nameC, winner) {
    ladder = applyResult(ladder, nameR, nameC, winner === 'R' ? 'A' : winner === 'C' ? 'B' : 'draw');
    save(ladder);
    render();
  }

  function render() {
    const el = global.document && global.document.getElementById('ladder');
    if (!el) return;
    el.innerHTML = '';
    const rows = ranked(ladder);
    if (!rows.length) {
      const li = global.document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No ranked games yet. Finish a game to join the ladder.';
      el.appendChild(li);
      return;
    }
    rows.forEach((p, i) => {
      const li = global.document.createElement('li');
      li.innerHTML = '<span class="who"></span><span class="rec"></span><strong></strong>';
      li.children[0].textContent = (i === 0 ? '👑 ' : '') + p.name;
      li.children[1].textContent = `${p.wins}W ${p.losses}L ${p.draws}D`;
      li.children[2].textContent = p.elo;
      el.appendChild(li);
    });
  }

  function clear() {
    ladder = {};
    save(ladder);
    render();
  }

  global.Ladder = {
    DEFAULT_NAMES, START_ELO, cleanName, expectedScore, applyResult, ranked, sanitize,
    loadNames, saveNames, record, render, clear,
  };
})(typeof window !== 'undefined' ? window : globalThis);
