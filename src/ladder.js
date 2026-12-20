// Player names, per-player stats and Elo ranking. Pure logic up top, localStorage + DOM below.
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name, fallback) {
    const n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return n || fallback;
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  // Returns new ratings. score is 1 if A won, 0 if B won, 0.5 for a draw.
  function elo(ra, rb, score) {
    const ea = expected(ra, rb);
    return {
      a: Math.round(ra + K * (score - ea)),
      b: Math.round(rb + K * ((1 - score) - (1 - ea))),
    };
  }

  function blank() {
    return { elo: START, wins: 0, losses: 0, draws: 0 };
  }

  // players: { [name]: { elo, wins, losses, draws } }. Mutates and returns it.
  // winner: 'R' (a won), 'C' (b won) or null (draw). Same-name games are ignored.
  function applyResult(players, a, b, winner) {
    if (a === b) return players;
    const pa = players[a] || (players[a] = blank());
    const pb = players[b] || (players[b] = blank());
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const next = elo(pa.elo, pb.elo, score);
    pa.elo = next.a;
    pb.elo = next.b;
    if (score === 1) { pa.wins++; pb.losses++; }
    else if (score === 0) { pb.wins++; pa.losses++; }
    else { pa.draws++; pb.draws++; }
    return players;
  }

  function createPlayers() {
    return Object.create(null); // prototype-free so names like __proto__ are ordinary keys
  }

  function ranking(players) {
    return Object.keys(players)
      .map((name) => ({ name, ...players[name] }))
      .sort((x, y) => y.elo - x.elo || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  const Ladder = { START, createPlayers, cleanName, expected, elo, applyResult, ranking };
  global.Ladder = Ladder;
  if (typeof module !== 'undefined' && module.exports) module.exports = Ladder;
  if (typeof document === 'undefined') return;

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const out = createPlayers();
        Object.keys(data).forEach((n) => {
          const p = data[n];
          if (p && typeof p.elo === 'number' && isFinite(p.elo)) out[n] = p;
        });
        return out;
      }
    } catch (e) { /* ignore */ }
    return createPlayers();
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      // storage unavailable; ladder lasts for this page view only
      return false;
    }
  }

  let players = load();
  let unsaved = false; // true while players holds results that storage rejected

  function loadNames() {
    try {
      const n = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { rabbit: cleanName(n.rabbit, 'Rabbit'), carrot: cleanName(n.carrot, 'Carrot') };
    } catch (e) {
      return { rabbit: 'Rabbit', carrot: 'Carrot' };
    }
  }

  let names = loadNames();

  function getNames() { return { ...names }; }

  function setNames(rabbit, carrot) {
    names = { rabbit: cleanName(rabbit, 'Rabbit'), carrot: cleanName(carrot, 'Carrot') };
    save(NAMES_KEY, names);
    return getNames();
  }

  // carrotName overrides the carrot player's name (e.g. "Computer (hard)").
  function record(winner, carrotName) {
    if (!unsaved) players = load(); // re-read so results saved by other tabs aren't overwritten
    applyResult(players, names.rabbit, carrotName || names.carrot, winner);
    unsaved = !save(KEY, players);
    render();
  }

  function render() {
    const el = document.getElementById('ladder');
    if (!el) return;
    el.innerHTML = '';
    const rows = ranking(players);
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No ranked games yet.';
      el.appendChild(li);
      return;
    }
    rows.forEach((r) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="name"></span><span class="rec"></span><strong></strong>';
      li.children[0].textContent = r.name;
      li.children[1].textContent = `${r.wins}W-${r.losses}L-${r.draws}D`;
      li.children[2].textContent = r.elo;
      el.appendChild(li);
    });
  }

  function clear() {
    players = createPlayers();
    unsaved = !save(KEY, players);
    render();
  }

  Object.assign(Ladder, { record, render, clear, getNames, setNames });
})(typeof window !== 'undefined' ? window : globalThis);
