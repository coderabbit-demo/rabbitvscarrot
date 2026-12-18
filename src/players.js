// Player names, per-player stats and Elo ladder. Logic is DOM-free; render() is the only DOM code
// and is a no-op when there is no page. Exposed on window.Players (globalThis under node).
(function (global) {
  const KEY = 'rabbitvscarrot:players';
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(raw, fallback) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return name || fallback;
  }

  function expectedScore(ra, rb) {
    return 1 / (1 + Math.pow(10, (rb - ra) / 400));
  }

  function blank() {
    return { rating: START_RATING, wins: 0, losses: 0, draws: 0 };
  }

  // Pure. `scoreA` is 1 (a won), 0.5 (draw) or 0 (a lost). Mutates and returns `table`.
  function applyResult(table, a, b, scoreA) {
    const key = (n) => n.toLowerCase();
    const pa = (table[key(a)] = table[key(a)] || { name: a, ...blank() });
    const pb = (table[key(b)] = table[key(b)] || { name: b, ...blank() });
    pa.name = a;
    pb.name = b;
    const ea = expectedScore(pa.rating, pb.rating);
    const ra = pa.rating;
    pa.rating = Math.round(ra + K * (scoreA - ea));
    pb.rating = Math.round(pb.rating + K * ((1 - scoreA) - (1 - ea)));
    if (scoreA === 1) { pa.wins++; pb.losses++; }
    else if (scoreA === 0) { pa.losses++; pb.wins++; }
    else { pa.draws++; pb.draws++; }
    return table;
  }

  function ranked(table) {
    return Object.keys(table)
      .map((k) => table[k])
      .sort((x, y) => y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  function load() {
    try {
      const data = JSON.parse(global.localStorage.getItem(KEY));
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (e) {
      return {};
    }
  }

  function save(table) {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(table));
    } catch (e) {
      // storage unavailable; ladder lasts for this page view only
    }
  }

  let table = load();

  // winner: 'R', 'C' or null for a draw. Same name on both sides is ignored (no self-rating).
  function record(rabbitName, carrotName, winner) {
    const a = cleanName(rabbitName, 'Rabbit');
    const b = cleanName(carrotName, 'Carrot');
    if (a.toLowerCase() === b.toLowerCase()) return;
    applyResult(table, a, b, winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5);
    save(table);
    render();
  }

  function ladder() {
    return ranked(table);
  }

  function clear() {
    table = {};
    save(table);
    render();
  }

  function render() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('leaderboard');
    if (!el) return;
    el.innerHTML = '';
    const rows = ranked(table);
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No games yet. Play one to join the ladder.';
      el.appendChild(li);
      return;
    }
    rows.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><strong></strong>';
      li.children[0].textContent = `${i === 0 ? '👑' : i + 1 + '.'} ${p.name}`;
      li.children[1].textContent = `${p.rating} · ${p.wins}W ${p.losses}L ${p.draws}D`;
      el.appendChild(li);
    });
  }

  global.Players = { cleanName, expectedScore, applyResult, ranked, record, ladder, clear, render, START_RATING };
})(typeof window !== 'undefined' ? window : globalThis);
