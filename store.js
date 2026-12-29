// Saving sessions and summing the week, no DOM. Storage is passed in so tests can fake it.
(function (root) {
  const KEY = "sahra.sessions";
  const valid = (s) => s && typeof s.exam === "string" && s.ms > 0 && Number.isFinite(s.ms) && Number.isFinite(s.end);

  // Missing, blocked or broken data gives an empty list instead of an error.
  function load(storage) {
    try {
      const data = JSON.parse(storage.getItem(KEY));
      return Array.isArray(data) ? data.filter(valid) : [];
    } catch {
      return [];
    }
  }

  // Re-reads before writing so a second tab does not erase sessions.
  function add(storage, session) {
    const sessions = load(storage);
    if (!valid(session)) return sessions;
    sessions.push(session);
    try {
      const old = storage.getItem(KEY);
      // Keep a copy of anything we could not fully read before overwriting it.
      if (old !== null && JSON.stringify(load(storage)) !== old) storage.setItem(KEY + ".backup", old);
      storage.setItem(KEY, JSON.stringify(sessions));
    } catch {
      return null; // not saved
    }
    return sessions;
  }

  function totals(sessions) {
    const sums = {};
    for (const s of sessions) sums[s.exam] = (sums[s.exam] || 0) + s.ms;
    return sums;
  }

  // Seven days, oldest first, ending today.
  function lastWeek(sessions, now) {
    return [6, 5, 4, 3, 2, 1, 0].map((back) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
      const day = date.toDateString();
      return { date, totals: totals(sessions.filter((s) => new Date(s.end).toDateString() === day)) };
    });
  }

  const api = { KEY, load, add, totals, lastWeek };
  if (typeof module !== "undefined") module.exports = api;
  else root.Store = api;
})(this);
