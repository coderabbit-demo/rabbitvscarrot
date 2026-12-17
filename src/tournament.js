(function (global) {
  function create() {
    return {
      round: 1,
      scores: { R: 0, C: 0 },
      winner: null,
      recorded: false
    };
  }

  function record(tournament, winner) {
    if (tournament.recorded || tournament.winner) return;
    tournament.recorded = true;

    if (winner) {
      tournament.scores[winner]++;
      if (tournament.scores[winner] >= 3) {
        tournament.winner = winner;
      }
    }
  }

  function nextRound(tournament) {
    if (!tournament.recorded || tournament.winner) return;
    tournament.round++;
    tournament.recorded = false;
  }

  global.Tournament = { create, record, nextRound };
})(typeof window !== 'undefined' ? window : globalThis);
