// Ranked ladder: renders the Elo table kept by src/players.js.
(function () {
  const { Players } = window;
  let table = Players.load();
  let names = Players.loadNames();

  function getNames() {
    return { ...names };
  }

  function setName(side, value) {
    names[side] = Players.cleanName(value, Players.DEFAULT_NAMES[side]);
    Players.saveNames(names);
    return names[side];
  }

  // winner: 'R', 'C' or null (draw). botLevel is set when the computer played the carrot.
  function record(winner, botLevel) {
    // two humans sharing one name would rate a player against themselves: skip
    if (!botLevel && names.R.toLowerCase() === names.C.toLowerCase()) return;
    Players.recordGame(table, names.R, names.C, winner, botLevel || null);
    Players.save(table);
    render();
  }

  function render() {
    const el = document.getElementById('leaderboard');
    if (!el) return;
    el.innerHTML = '';
    const rows = Players.ranked(table);
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No games yet. Finish a game to get ranked.';
      el.appendChild(li);
      return;
    }
    rows.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="who"></span><span class="rec"></span><strong></strong>';
      li.children[0].textContent = (i === 0 ? '👑 ' : '') + p.name;
      li.children[1].textContent = `${p.wins}W ${p.losses}L ${p.draws}D`;
      li.children[2].textContent = p.rating;
      el.appendChild(li);
    });
  }

  function clear() {
    table = Players.newTable();
    Players.save(table);
    render();
  }

  window.Leaderboard = { record, render, clear, getNames, setName };
})();
