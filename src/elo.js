// Pure Elo ladder logic. No DOM and no storage so it can be tested with node.
(function (global) {
  const START_RATING = 1000;
  const K = 32;
  const MAX_NAME = 16;

  function cleanName(raw, fallback) {
    const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    return name || fallback;
  }

  function keyOf(name) {
    return name.toLowerCase();
  }

  function expected(ra, rb) {
    return 1 / (1 + Math.pow(10, (rb - ra) / 400));
  }

  function blank(name) {
    return { name, rating: START_RATING, wins: 0, losses: 0, draws: 0 };
  }

  // Apply a finished game to `ladder` (a plain object keyed by lowercase name).
  // `result` is 'a' (a won), 'b' (b won) or 'draw'. Returns false if ignored.
  function applyResult(ladder, nameA, nameB, result) {
    const ka = keyOf(nameA);
    const kb = keyOf(nameB);
    if (ka === kb) return false; // a player cannot rank against themselves
    const a = ladder[ka] || (ladder[ka] = blank(nameA));
    const b = ladder[kb] || (ladder[kb] = blank(nameB));
    const scoreA = result === 'a' ? 1 : result === 'b' ? 0 : 0.5;
    const ea = expected(a.rating, b.rating);
    const da = Math.round(K * (scoreA - ea));
    a.rating += da;
    b.rating -= da; // zero-sum, so ratings never drift
    if (result === 'a') { a.wins++; b.losses++; }
    else if (result === 'b') { b.wins++; a.losses++; }
    else { a.draws++; b.draws++; }
    return true;
  }

  // Players sorted best first; ties broken by wins then name.
  function ranked(ladder) {
    return Object.values(ladder).sort((x, y) =>
      y.rating - x.rating || y.wins - x.wins || x.name.localeCompare(y.name));
  }

  global.Elo = { START_RATING, K, MAX_NAME, cleanName, keyOf, expected, applyResult, ranked };
})(typeof window !== 'undefined' ? window : globalThis);
