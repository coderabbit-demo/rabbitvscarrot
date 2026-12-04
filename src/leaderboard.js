(function () {
  const KEY = 'rabbitvscarrot:leaderboard';
  const FIELDS = { R: 'rabbit', C: 'carrot' };
  const EMPTY = { rabbit: 0, carrot: 0, draws: 0 };

  function load() {
    let raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
    try {
      return { ...EMPTY, ...JSON.parse(raw) };
    } catch (e) {
      return { ...EMPTY };
    }
  }

  function save(scores) {
    try {
      localStorage.setItem(KEY, JSON.stringify(scores));
      return true;
    } catch (e) {
      // storage unavailable; scores last for this page view only
      return false;
    }
  }

  let scores = load() || { ...EMPTY };
  let pendingScores = { ...EMPTY };
  let pendingGames = [];
  let clearScoresPending = false;
  let clearLadderPending = false;

  // `names` is optional: { R: 'Alice', C: 'Bob', bot: false } to also update the ranked ladder.
  let ladder = window.Ladder.load();

  let lastChange = null;

  function applyGame({ names, score }) {
    const result = window.Ladder.applyResult(ladder.players, names.R, names.C, score);
    // Bot identities must not overwrite the saved human carrot name.
    ladder.names = { R: names.R, C: names.bot ? ladder.names.C : names.C };
    lastChange = result ? { R: result.a, C: result.b, names } : null;
  }

  // Rebuild each view from storage plus its pending changes. A successful
  // write clears only the changes for that key, since either write can fail.
  function sync(field, game) {
    const savedScores = load();
    if (savedScores) {
      scores = clearScoresPending ? { ...EMPTY } : savedScores;
      for (const key of Object.keys(EMPTY)) scores[key] += pendingScores[key];
      if (save(scores)) {
        pendingScores = { ...EMPTY };
        clearScoresPending = false;
      }
    } else if (field) {
      scores[field] += 1;
    }

    const savedLadder = window.Ladder.load(null);
    if (savedLadder) {
      ladder = clearLadderPending ? { players: {}, names: savedLadder.names } : savedLadder;
      pendingGames.forEach(applyGame);
      if ((clearLadderPending || pendingGames.length) && window.Ladder.save(ladder)) {
        pendingGames = [];
        clearLadderPending = false;
      }
    } else if (game) {
      applyGame(game);
    }
    render();
  }

  function record(winner, names) {
    const field = FIELDS[winner] || 'draws';
    const score = winner === 'R' ? 1 : winner === 'C' ? 0 : 0.5;
    const game = names ? { names: { ...names }, score } : null;
    pendingScores[field] += 1;
    if (game) pendingGames.push(game);
    sync(field, game);
  }

  function render() {
    const el = document.getElementById('leaderboard');
    if (!el) return;
    el.innerHTML = '';
    const ranked = window.Ladder.ranking(ladder.players);
    if (!ranked.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No ranked games yet. Finish a game to join the ladder.';
      el.appendChild(li);
    }
    ranked.forEach((p, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="rank"></span><span class="who"></span><span class="rec"></span><strong></strong>';
      li.children[0].textContent = i === 0 ? '👑' : `${i + 1}.`;
      li.children[1].textContent = p.name;
      li.children[2].textContent = `${p.wins}W ${p.losses}L ${p.draws}D`;
      li.children[3].textContent = p.elo;
      el.appendChild(li);
    });
    const draws = document.getElementById('draws');
    if (draws) {
      let text = `🐰 ${scores.rabbit} · 🥕 ${scores.carrot} · Draws: ${scores.draws}`;
      if (lastChange) {
        const fmt = (d) => (d > 0 ? `+${d}` : String(d));
        text += ` · Last game: ${lastChange.names.R} ${fmt(lastChange.R)}, ${lastChange.names.C} ${fmt(lastChange.C)}`;
      }
      draws.textContent = text;
    }
  }

  function clear() {
    scores = { ...EMPTY };
    ladder = { players: {}, names: ladder.names };
    lastChange = null;
    pendingScores = { ...EMPTY };
    pendingGames = [];
    clearScoresPending = true;
    clearLadderPending = true;
    sync();
  }

  window.Leaderboard = { record, render, clear, savedNames: () => ladder.names };
})();
