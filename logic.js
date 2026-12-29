// Exam and timer logic, no DOM. The clock is passed in so tests can fake it.
(function (root) {
  const EXAMS = [
    ["Modélisation", 10, "#8fb8de"], ["Rédaction", 11, "#e5a98c"], ["BI", 12, "#9ccfb0"],
    ["ML", 14, "#f2d479"], ["RCR", 17, "#d99aa8"], ["RO", 19, "#7fc4c4"], ["HPC", 21, "#c2c98f"],
  ].map(([name, day, color]) => ({ name, color, date: [2027, 1, day], goalHours: 10 }));

  // Calendar days from today to the exam (0 = today, negative = past).
  function daysLeft([y, m, d], now) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((Date.UTC(y, m - 1, d) - today) / 86400000);
  }

  // Upcoming exams closest first, then past ones at the bottom.
  function sortExams(exams, now) {
    const rows = exams.map((e) => ({ ...e, days: daysLeft(e.date, now) }));
    return [
      ...rows.filter((e) => e.days >= 0).sort((a, b) => a.days - b.days),
      ...rows.filter((e) => e.days < 0).sort((a, b) => b.days - a.days),
    ];
  }

  function progress(studiedMs, goalHours) {
    return Math.min(1, studiedMs / (goalHours * 3600000));
  }

  function createTimer(clock) {
    let status = "idle", duration = 0, banked = 0, since = 0, exam = null;
    const elapsed = () =>
      status === "idle" ? 0 : Math.min(duration, banked + (status === "running" ? clock() - since : 0));
    function end() {
      const result = { exam, ms: elapsed() };
      status = "idle";
      return result;
    }
    return {
      get status() { return status; },
      get exam() { return exam; },
      elapsed,
      remaining: (idleMinutes) => (status === "idle" ? idleMinutes * 60000 : duration - elapsed()),
      fraction: () => (status === "idle" ? 0 : elapsed() / duration),
      start(examName, minutes) {
        if (status === "paused") { status = "running"; since = clock(); return; }
        if (status !== "idle") return;
        exam = examName; duration = minutes * 60000; banked = 0; since = clock(); status = "running";
      },
      pause() {
        if (status !== "running") return;
        banked = elapsed(); status = "paused";
      },
      stop: () => (status === "idle" ? null : end()),
      // Returns the finished session once the time is up, otherwise null.
      tick: () => (status === "running" && elapsed() >= duration ? end() : null),
    };
  }

  const api = { EXAMS, daysLeft, sortExams, progress, createTimer };
  if (typeof module !== "undefined") module.exports = api;
  else root.Sahra = api;
})(this);
