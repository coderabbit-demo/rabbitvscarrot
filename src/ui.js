(function () {
  const { createGame, move, PLAYERS } = window.Game;

  const MARKS = { [PLAYERS.RABBIT]: '🐰', [PLAYERS.CARROT]: '🥕' };
  const NAMES = { [PLAYERS.RABBIT]: 'Rabbit', [PLAYERS.CARROT]: 'Carrot' };

  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const resetEl = document.getElementById('reset');

  let tournament = window.Tournament.create();
  const scoreEl = document.getElementById('score');
  let state = createGame();
  const cells = [];

  function build() {
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('button');
      cell.className = 'cell';
      cell.type = 'button';
      cell.dataset.index = String(i);
      cell.addEventListener('click', () => play(i));
      boardEl.appendChild(cell);
      cells.push(cell);
    }
  }

  function play(index) {
    if (!move(state, index)) return;
    if (state.over) {
      window.Tournament.record(tournament, state.winner);
    }
    render();
  }

  function render() {
    scoreEl.textContent = `Round ${tournament.round} | 🐰 ${tournament.scores.R} - ${tournament.scores.C} 🥕 | First to 3`;
    resetEl.textContent = state.over ? 'Next round' : 'Restart round';
    resetEl.disabled = Boolean(tournament.winner);
    state.board.forEach((mark, i) => {
      cells[i].textContent = mark ? MARKS[mark] : '';
      cells[i].disabled = mark !== null || state.over;
    });

    if (tournament.winner) {
      statusEl.textContent = `${NAMES[tournament.winner]} wins the tournament!`;
      if (state.line) state.line.forEach((i) => cells[i].classList.add('win'));
    } else if (state.winner) {
      statusEl.textContent = `${NAMES[state.winner]} ${MARKS[state.winner]} wins!`;
      if (state.line) state.line.forEach((i) => cells[i].classList.add('win'));
    } else if (state.over) {
      statusEl.textContent = "It's a draw!";
    } else {
      statusEl.textContent = `${NAMES[state.turn]} ${MARKS[state.turn]} to move`;
    }
  }

  function reset() {
    if (state.over) window.Tournament.nextRound(tournament);
    state = createGame(
      tournament.round % 2 === 1 ? PLAYERS.RABBIT : PLAYERS.CARROT
    );
    cells.forEach((cell) => {
      cell.classList.remove('win');
      cell.disabled = false;
    });
    render();
  }

  resetEl.addEventListener('click', reset);
  document.getElementById('new-tournament').addEventListener('click', () => {
    tournament = window.Tournament.create();
    state = createGame();
    reset();
  });

  build();
  render();
})();
