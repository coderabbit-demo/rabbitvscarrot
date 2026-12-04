(function () {
  const { createGame, move, PLAYERS } = window.Game;
  const { Daily, Ai, Adaptive } = window;

  const MARKS = { [PLAYERS.RABBIT]: '🐰', [PLAYERS.CARROT]: '🥕' };
  const NAMES = { [PLAYERS.RABBIT]: 'Rabbit', [PLAYERS.CARROT]: 'Carrot' };
  const CARROT_DELAY_MS = 450;

  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const resetEl = document.getElementById('reset');
  const modeFreeEl = document.getElementById('mode-free');
  const modeDailyEl = document.getElementById('mode-daily');
  const streakEl = document.getElementById('streak');
  const opponentEl = document.getElementById('opponent');
  const opponentWrapEl = document.getElementById('opponent-wrap');
  const adaptiveInfoEl = document.getElementById('adaptive-info');
  const adaptiveNoteEl = document.getElementById('adaptive-note');
  const resetAdaptiveEl = document.getElementById('reset-adaptive');
  const nameRabbitEl = document.getElementById('name-rabbit');
  const nameCarrotEl = document.getElementById('name-carrot');
  const namesEl = document.getElementById('names');
  const dailyNoteEl = document.getElementById('daily-note');

  let state = createGame();
  let challenge = null; // { puzzle, rabbitMoves, locked, message } while in daily mode
  let carrotTimer = null;
  let gameNames = null; // identities captured when the game starts, so edits mid-game can't misattribute it
  let opponent = Ai.loadLevel(); // 'human' or an Ai level; the computer plays the carrot in free play
  let gameOpponent = opponent; // the actual level is fixed for the whole game
  let gameId = null;
  let recorded = false;
  let storage;
  try { storage = window.localStorage; } catch (e) { storage = null; }
  const adaptive = Adaptive.createStore(storage);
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

  // Ladder identities. Against the computer the carrot is a rated bot named after its level.
  function playerNames() {
    const { cleanName } = window.Ladder;
    const carrot = gameOpponent === 'human'
      ? cleanName(nameCarrotEl.value, 'Carrot')
      : `Computer (${gameOpponent})`;
    return { R: cleanName(nameRabbitEl.value, 'Rabbit'), C: carrot, bot: gameOpponent !== 'human' };
  }

  function play(index) {
    if (challenge) return playChallenge(index);
    if (computerTurn()) return;
    if (!move(state, index)) return;
    afterFreeMove();
  }

  function computerTurn() {
    return gameOpponent !== 'human' && (state.turn === PLAYERS.CARROT || carrotTimer !== null);
  }

  function afterFreeMove() {
    render();
    if (state.over) {
      if (!recorded) {
        recorded = true;
        window.Leaderboard.record(state.winner, gameNames || playerNames());
        if (opponent === 'adaptive') {
          adaptive.record(gameId, gameNames.R, gameOpponent,
            state.winner === PLAYERS.RABBIT ? 1 : state.winner === PLAYERS.CARROT ? -1 : 0);
          renderAdaptive();
        }
      }
      return;
    }
    if (computerTurn()) {
      carrotTimer = setTimeout(() => {
        carrotTimer = null;
        move(state, Ai.chooseMove(state.board, PLAYERS.CARROT, gameOpponent));
        afterFreeMove();
      }, CARROT_DELAY_MS);
    }
  }

  function playChallenge(index) {
    if (challenge.locked) return;
    if (challenge.puzzle.key !== Daily.dateKey()) {
      setMode(true); // past midnight: load today's puzzle instead of crediting yesterday's
      return;
    }
    if (!move(state, index)) return;
    challenge.rabbitMoves += 1;

    if (state.winner === PLAYERS.RABBIT) return finishChallenge(true);
    if (state.over || challenge.rabbitMoves >= challenge.puzzle.maxMoves) return finishChallenge(false);

    challenge.locked = true;
    render();
    carrotTimer = setTimeout(() => {
      carrotTimer = null;
      move(state, Daily.carrotReply(state.board));
      challenge.locked = false;
      if (state.over) return finishChallenge(false);
      render();
    }, CARROT_DELAY_MS);
  }

  function finishChallenge(won) {
    state.over = true;
    if (won) {
      const result = Daily.complete();
      challenge.message = `Solved! 🔥 ${result.streak}-day streak`;
    } else {
      challenge.message = `Not this time. Win in ${challenge.puzzle.maxMoves} moves. Press Retry.`;
    }
    render();
    renderDaily();
  }

  function render() {
    state.board.forEach((mark, i) => {
      cells[i].textContent = mark ? MARKS[mark] : '';
      cells[i].disabled = mark !== null || state.over || (challenge !== null && challenge.locked) ||
        (challenge === null && computerTurn());
    });
    if (state.line) state.line.forEach((i) => cells[i].classList.add('win'));

    if (challenge) {
      const { puzzle, rabbitMoves, message } = challenge;
      statusEl.textContent =
        message || `Daily challenge: win in ${puzzle.maxMoves} moves (move ${rabbitMoves + 1} of ${puzzle.maxMoves})`;
    } else if (state.winner) {
      statusEl.textContent = `${NAMES[state.winner]} ${MARKS[state.winner]} wins!`;
    } else if (state.over) {
      statusEl.textContent = "It's a draw!";
    } else {
      statusEl.textContent = `${NAMES[state.turn]} ${MARKS[state.turn]} to move`;
    }
    opponentWrapEl.hidden = challenge !== null;
    adaptiveInfoEl.hidden = challenge !== null || opponent !== 'adaptive';
    namesEl.hidden = challenge !== null;
    nameCarrotEl.disabled = opponent !== 'human';
    nameCarrotEl.parentElement.hidden = opponent !== 'human';
    resetEl.textContent = challenge ? 'Retry' : 'Reset';
    renderAdaptive();
  }

  function renderAdaptive() {
    if (challenge || opponent !== 'adaptive' || !gameNames) return;
    const progress = adaptive.status(gameNames.R);
    const next = state.over && progress.level !== gameOpponent ? ` Next game: ${progress.level}.` : '';
    const storageNote = progress.persistent ? '' : ' Progress is available only in this tab.';
    adaptiveNoteEl.textContent = `Adaptive level: ${gameOpponent}.${next} ${progress.gamesInBlock} of 4 games in this block.${storageNote}`;
  }

  function renderDaily() {
    const s = Daily.status();
    streakEl.textContent = `🔥 Streak: ${s.streak} · Best: ${s.best} · ❄️ Freezes: ${s.freezes}`;
    const notes = {
      new: 'Solve today’s challenge to start a streak.',
      done: '✅ Today’s challenge is solved. Come back tomorrow!',
      'at-risk': 'Solve today’s challenge to keep your streak alive.',
      frozen: 'You missed a day, but a freeze will protect your streak if you solve today’s challenge.',
      broken: 'Streak lost. Solve today’s challenge to start a new one.',
    };
    dailyNoteEl.textContent = notes[s.state];
  }

  function clearTimer() {
    if (carrotTimer !== null) {
      clearTimeout(carrotTimer);
      carrotTimer = null;
    }
  }

  function startGame() {
    clearTimer();
    cells.forEach((cell) => cell.classList.remove('win'));
    if (challenge) {
      if (challenge.puzzle.key !== Daily.dateKey()) {
        const fresh = Daily.puzzleFor(Daily.dateKey());
        if (!fresh) return setMode(false);
        challenge.puzzle = fresh;
        renderDaily();
      }
      state = createGame();
      state.board = challenge.puzzle.board.slice();
      challenge = { puzzle: challenge.puzzle, rabbitMoves: 0, locked: false, message: '' };
    } else {
      state = createGame();
      gameOpponent = opponent === 'adaptive'
        ? adaptive.status(window.Ladder.cleanName(nameRabbitEl.value, 'Rabbit')).level
        : opponent;
      gameNames = playerNames();
      gameId = Adaptive.newId();
      recorded = false;
    }
    render();
  }

  function setMode(daily) {
    modeFreeEl.setAttribute('aria-pressed', String(!daily));
    modeDailyEl.setAttribute('aria-pressed', String(daily));
    if (daily) {
      const puzzle = Daily.puzzleFor(Daily.dateKey());
      if (!puzzle) return setMode(false);
      challenge = { puzzle, rabbitMoves: 0, locked: false, message: '' };
    } else {
      challenge = null;
    }
    startGame();
    renderDaily();
  }

  const saved = window.Leaderboard.savedNames();
  if (saved.R) nameRabbitEl.value = saved.R;
  if (saved.C && !/^Computer \(/.test(saved.C)) nameCarrotEl.value = saved.C;
  opponentEl.value = opponent;
  opponentEl.addEventListener('change', () => {
    opponent = opponentEl.value;
    Ai.saveLevel(opponent);
    startGame();
  });
  // Names are captured per game: an edit applies at once before the first move, otherwise from the next game.
  [nameRabbitEl, nameCarrotEl].forEach((el) => el.addEventListener('change', () => {
    if (!challenge && state.board.every((c) => c === null)) {
      if (opponent === 'adaptive') {
        gameOpponent = adaptive.status(window.Ladder.cleanName(nameRabbitEl.value, 'Rabbit')).level;
      }
      gameNames = playerNames();
      render();
    }
  }));
  resetAdaptiveEl.addEventListener('click', () => {
    adaptive.reset(Adaptive.newId(), gameNames.R);
    if (state.board.every((cell) => cell === null)) gameOpponent = adaptive.status(gameNames.R).level;
    if (state.board.every((cell) => cell === null)) gameNames = playerNames();
    render();
  });
  resetEl.addEventListener('click', startGame);
  modeFreeEl.addEventListener('click', () => setMode(false));
  modeDailyEl.addEventListener('click', () => setMode(true));
  document.getElementById('clear-scores').addEventListener('click', window.Leaderboard.clear);
  window.Leaderboard.render();
  build();
  setMode(false);
  renderDaily();
})();
