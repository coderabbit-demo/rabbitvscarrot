// Adaptive computer difficulty. Each result has its own storage key so two
// tabs cannot overwrite each other's progress.
(function (global) {
  const PREFIX = 'rabbitvscarrot:adaptive:event:';
  const LEVELS = ['easy', 'medium', 'hard'];
  const BLOCK_SIZE = 4;

  function playerKey(name) {
    return String(name).toLowerCase();
  }

  function validEvent(event) {
    return event && typeof event.id === 'string' && event.id.length > 0 &&
      typeof event.player === 'string' && Number.isFinite(event.time) &&
      (event.type === 'reset' || (event.type === 'game' &&
        LEVELS.includes(event.level) && [-1, 0, 1].includes(event.result)));
  }

  function calculate(events, name) {
    const player = playerKey(name);
    const ordered = events.filter((event) => validEvent(event) && event.player === player)
      .slice().sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
    let level = 1;
    let results = [];
    for (const event of ordered) {
      if (event.type === 'reset') {
        level = 1;
        results = [];
      } else if (event.level === LEVELS[level]) {
        results.push(event.result);
        if (results.length === BLOCK_SIZE) {
          const wins = results.filter((result) => result === 1).length;
          const losses = results.filter((result) => result === -1).length;
          if (wins >= 3) level = Math.min(level + 1, LEVELS.length - 1);
          else if (losses >= 3) level = Math.max(level - 1, 0);
          results = [];
        }
      }
      // A game started in another tab at an outdated level is still a valid
      // game, but does not change the current difficulty's block.
    }
    return { level: LEVELS[level], gamesInBlock: results.length };
  }

  function createStore(storage) {
    const memory = new Map();
    let persistent = true;

    function events() {
      const merged = new Map(memory);
      try {
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i);
          if (!key || !key.startsWith(PREFIX)) continue;
          try {
            const event = JSON.parse(storage.getItem(key));
            if (validEvent(event) && key === PREFIX + event.id && !merged.has(event.id)) {
              merged.set(event.id, event);
            }
          } catch (e) { /* ignore malformed entries */ }
        }
      } catch (e) {
        persistent = false;
      }
      return Array.from(merged.values());
    }

    function append(event) {
      const existingEvents = events();
      if (existingEvents.some((existing) => existing.id === event.id)) return;
      // Preserve the order of sequential actions even within one millisecond
      // or when the system clock moves backwards.
      event.time = existingEvents.reduce((time, existing) => Math.max(time, existing.time + 1), event.time);
      memory.set(event.id, event);
      try {
        storage.setItem(PREFIX + event.id, JSON.stringify(event));
      } catch (e) {
        persistent = false;
      }
    }

    function status(name) {
      return { ...calculate(events(), name), persistent };
    }

    return {
      status,
      record(id, name, level, result) {
        const event = { id, player: playerKey(name), type: 'game', level, result, time: Date.now() };
        if (validEvent(event)) append(event);
        return status(name);
      },
      reset(id, name) {
        append({ id, player: playerKey(name), type: 'reset', time: Date.now() });
        return status(name);
      },
    };
  }

  function newId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  }

  global.Adaptive = { BLOCK_SIZE, calculate, createStore, newId };
})(typeof window !== 'undefined' ? window : globalThis);
