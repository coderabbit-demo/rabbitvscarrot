// Ranked ladder: per-player stats and Elo ratings, persisted in localStorage.
(function () {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const DEFAULT_NAMES = { rabbit: 'Rabbit', carrot: 'Carrot' };
  const MAX_ROWS = 10;

  function sanitize(raw) {
    const ladder = Object.create(null);
    if (!raw || typeof raw !== 'object') return ladder;
    Object.values(raw).forEach((p) => {
      if (!p || typeof p.name !== 'string' || !Number.isFinite(p.rating)) return;
      const name = window.Elo.cleanName(p.name, '');
      if (!name) return;
      const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
      ladder[window.Elo.keyOf(name)] = {
        name, rating: Math.round(p.rating), wins: n(p.wins), losses: n(p.losses), draws: n(p.draws),
      };
    });
    return ladder;
  }

  function load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return Object.create(null);
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(ladder));
    } catch (e) {
      // storage unavailable; ratings last for this page view only
    }
  }

  function loadNames() {
    try {
      const raw = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return {
        rabbit: window.Elo.cleanName(raw.rabbit, DEFAULT_NAMES.rabbit),
        carrot: window.Elo.cleanName(raw.carrot, DEFAULT_NAMES.carrot),
      };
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

  // winner is 'R', 'C' or null (draw); names are { rabbit, carrot } snapshotted at game start.
  function record(winner, names) {
    const result = winner === 'R' ? 'a' : winner === 'C' ? 'b' : 'draw';
    if (window.Elo.applyResult(ladder, names.rabbit, names.carrot, result)) save();
    render();
  }

  function render() {
    const el = document.getElementById('leaderboard');
    if (!el) return;
    el.innerHTML = '';
    const rows = window.Elo.ranked(ladder).slice(0, MAX_ROWS);
    const empty = document.getElementById('draws');
    if (empty) empty.textContent = rows.length ? '' : 'No ranked games yet. Win one to get on the ladder!';
    rows.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><strong></strong>';
      li.children[0].textContent = `${i === 0 ? '👑' : i + 1 + '.'} ${p.name} (${p.wins}W ${p.losses}L ${p.draws}D)`;
      li.children[1].textContent = p.rating;
      el.appendChild(li);
    });
  }

  function clear() {
    ladder = Object.create(null);
    save();
    render();
  }

  window.Leaderboard = { record, render, clear, loadNames, saveNames, DEFAULT_NAMES };
})();
