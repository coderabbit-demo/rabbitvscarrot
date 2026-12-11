// Player names, per-player stats and Elo ranking (localStorage). The rating
// maths is pure; only render() touches the DOM.
(function (global) {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const START_RATING = 1000;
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

  // Returns new ratings. scoreA is 1 (A won), 0.5 (draw) or 0 (A lost).
  function newRatings(ra, rb, scoreA) {
    const ea = expected(ra, rb);
    return {
      a: Math.round(ra + K * (scoreA - ea)),
      b: Math.round(rb + K * ((1 - scoreA) - (1 - ea))),
    };
  }

  function blank(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
  }

  // players: { [lowercased name]: {name, rating, wins, losses, draws} }
  // Records one game between two named players. winner is 'a', 'b' or null (draw).
  function applyResult(players, nameA, nameB, winner) {
    const ka = keyOf(nameA);
    const kb = keyOf(nameB);
    if (ka === kb) return players; // playing yourself earns nothing
    const a = players[ka] || blank(nameA);
    const b = players[kb] || blank(nameB);
    const scoreA = winner === 'a' ? 1 : winner === 'b' ? 0 : 0.5;
    const r = newRatings(a.rating, b.rating, scoreA);
    a.rating = r.a;
    b.rating = r.b;
    if (winner === 'a') { a.wins++; b.losses++; }
    else if (winner === 'b') { b.wins++; a.losses++; }
    else { a.draws++; b.draws++; }
    players[ka] = a;
    players[kb] = b;
    return players;
  }

  function ranking(players) {
    return Object.values(players).sort(
      (x, y) => y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name)
    );
  }

  const api = { cleanName, expected, newRatings, applyResult, ranking, START_RATING, MAX_NAME };

  if (typeof document !== 'undefined') {
    let store = null;
    try {
      store = global.localStorage; // the getter itself can throw under strict privacy settings
    } catch (e) { /* no storage: ratings last for this page view only */ }
    const read = (key) => {
      try {
        const v = JSON.parse(store.getItem(key));
        return v && typeof v === 'object' ? v : null;
      } catch (e) {
        return null;
      }
    };
    const write = (key, value) => {
      try {
        store.setItem(key, JSON.stringify(value));
      } catch (e) { /* storage unavailable: ratings last for this page view only */ }
    };

    // Null-prototype dictionary so a name like "__proto__" is just another key.
    const fresh = (src) => Object.assign(Object.create(null), src);
    let players = fresh(read(KEY));
    let names = Object.assign({ rabbit: '', carrot: '' }, read(NAMES_KEY));

    api.getNames = () => ({ rabbit: cleanName(names.rabbit, 'Rabbit'), carrot: cleanName(names.carrot, 'Carrot') });
    api.rawNames = () => names;
    api.setName = (side, value) => {
      names[side] = cleanName(value, '');
      write(NAMES_KEY, names);
    };
    // winner: 'R', 'C' or null. carrotName overrides the carrot player's name (computer opponent).
    api.record = (winner, carrotName) => {
      const n = api.getNames();
      const c = carrotName || n.carrot;
      applyResult(players, n.rabbit, c, winner === 'R' ? 'a' : winner === 'C' ? 'b' : null);
      write(KEY, players);
      api.render();
    };
    api.clear = () => {
      players = fresh();
      write(KEY, players);
      api.render();
    };
    api.render = () => {
      const el = document.getElementById('leaderboard');
      if (!el) return;
      const rows = ranking(players);
      el.innerHTML = '';
      if (!rows.length) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'No games yet. Play one to get ranked!';
        el.appendChild(li);
      }
      rows.forEach((p, i) => {
        const li = document.createElement('li');
        li.innerHTML = '<span></span><strong></strong>';
        li.children[0].textContent = `${i === 0 ? '👑' : i + 1 + '.'} ${p.name} (${p.wins}W ${p.losses}L ${p.draws}D)`;
        li.children[1].textContent = p.rating;
        el.appendChild(li);
      });
    };
  }

  global.Ladder = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
