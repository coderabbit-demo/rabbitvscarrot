(function () {
  const KEY = 'rabbitvscarrot:ladder';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(name) {
    return String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  }

  function keyOf(name) {
    return cleanName(name).toLowerCase();
  }

  function expected(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Prototype-free map so names like "__proto__" or "constructor" are ordinary keys.
  function copyMap(src) {
    const out = Object.create(null);
    Object.keys(src).forEach((k) => { out[k] = src[k]; });
    return out;
  }

  function newPlayer(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
  }

  // Pure: returns a new players map after a game. winner is 'R', 'C' or null (draw).
  function applyResult(players, rabbitName, carrotName, winner) {
    const rn = cleanName(rabbitName);
    const cn = cleanName(carrotName);
    const rk = keyOf(rn);
    const ck = keyOf(cn);
    if (!rk || !ck || rk === ck) return players; // need two distinct named players
    const next = copyMap(players);
    const r = { ...(has(next, rk) ? next[rk] : newPlayer(rn)) };
    const c = { ...(has(next, ck) ? next[ck] : newPlayer(cn)) };
    const rScore = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const rExp = expected(r.rating, c.rating);
    r.rating = Math.round(r.rating + K * (rScore - rExp));
    c.rating = Math.round(c.rating + K * ((1 - rScore) - (1 - rExp)));
    if (winner === 'R') { r.wins++; c.losses++; }
    else if (winner === 'C') { c.wins++; r.losses++; }
    else { r.draws++; c.draws++; }
    next[rk] = r;
    next[ck] = c;
    return next;
  }

  // Pure: players sorted by rating (then wins, then name).
  function ranking(players) {
    return Object.keys(players)
      .map((k) => players[k])
      .sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.name.localeCompare(b.name));
  }

  function sanitize(raw) {
    const out = Object.create(null);
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach((k) => {
      const p = raw[k];
      if (!p || typeof p !== 'object' || !cleanName(p.name)) return;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      out[keyOf(p.name)] = {
        name: cleanName(p.name),
        rating: Math.round(num(p.rating, START_RATING)),
        wins: Math.max(0, num(p.wins, 0)),
        losses: Math.max(0, num(p.losses, 0)),
        draws: Math.max(0, num(p.draws, 0)),
      };
    });
    return out;
  }

  const Store = {
    load() {
      try {
        return sanitize(JSON.parse(localStorage.getItem(KEY)));
      } catch (e) {
        return Object.create(null);
      }
    },
    save(players) {
      try {
        localStorage.setItem(KEY, JSON.stringify(players));
      } catch (e) {
        // storage unavailable; ladder lasts for this page view only
      }
    },
  };

  let players = Store.load();

  function record(rabbitName, carrotName, winner) {
    players = applyResult(players, rabbitName, carrotName, winner);
    Store.save(players);
    render();
  }

  function render() {
    const el = document.getElementById('ladder');
    if (!el) return;
    el.innerHTML = '';
    const rows = ranking(players);
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'ladder-empty';
      li.textContent = 'No ranked games yet. Enter two names and play!';
      el.appendChild(li);
      return;
    }
    rows.slice(0, 10).forEach((p) => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><em></em><strong></strong>';
      li.children[0].textContent = p.name;
      li.children[1].textContent = `${p.wins}W ${p.losses}L ${p.draws}D`;
      li.children[2].textContent = p.rating;
      el.appendChild(li);
    });
  }

  function clear() {
    players = Object.create(null);
    Store.save(players);
    render();
  }

  window.Ladder = { START_RATING, cleanName, expected, applyResult, ranking, record, render, clear };
})();
