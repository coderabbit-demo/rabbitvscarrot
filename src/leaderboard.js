// Ranked ladder: persists the Players store in localStorage and renders it.
(function () {
  const KEY = 'rabbitvscarrot:ladder';
  const NAMES_KEY = 'rabbitvscarrot:names';
  const { Players } = window;

  function load() {
    try {
      return Players.sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return Players.emptyStore();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch (e) {
      // storage unavailable; the ladder lasts for this page view only
    }
  }

  let store = load();

  function loadNames() {
    try {
      const n = JSON.parse(localStorage.getItem(NAMES_KEY)) || {};
      return { rabbit: Players.cleanName(n.rabbit), carrot: Players.cleanName(n.carrot) };
    } catch (e) {
      return { rabbit: '', carrot: '' };
    }
  }

  function saveNames(names) {
    try {
      localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } catch (e) {
      // ignore
    }
  }

  // winner: 'R', 'C' or null (draw). Returns the rating changes, or null if unrated.
  function record(rabbitName, carrotName, winner) {
    const result = winner === 'R' ? 'A' : winner === 'C' ? 'B' : 'draw';
    const change = Players.recordGame(store, rabbitName, carrotName, result);
    if (change) save();
    render();
    return change;
  }

  function render() {
    const el = document.getElementById('leaderboard');
    if (!el) return;
    el.innerHTML = '';
    const rows = Players.ladder(store);
    const empty = document.getElementById('ladder-empty');
    if (empty) empty.hidden = rows.length > 0;
    rows.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="rank"></span><span class="who"></span><span class="rec"></span><strong></strong>';
      li.children[0].textContent = i === 0 ? '👑' : String(i + 1);
      li.children[1].textContent = p.name;
      li.children[2].textContent = `${p.wins}W ${p.losses}L ${p.draws}D`;
      li.children[3].textContent = p.rating;
      el.appendChild(li);
    });
  }

  function clear() {
    store = Players.emptyStore();
    save();
    render();
  }

  window.Leaderboard = { record, render, clear, loadNames, saveNames };
})();
