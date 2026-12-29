const test = require("node:test");
const assert = require("node:assert");
const { EXAMS, daysLeft, sortExams, progress, createTimer } = require("./logic.js");

const MIN = 60000;
function fakeClock() {
  let t = 0;
  const clock = () => t;
  clock.advance = (minutes) => { t += minutes * MIN; };
  return clock;
}

test("days left counts calendar days", () => {
  assert.strictEqual(daysLeft([2027, 1, 10], new Date(2026, 11, 29, 23, 59)), 12);
  assert.strictEqual(daysLeft([2027, 1, 10], new Date(2027, 0, 10, 8)), 0);
});

test("closest exam first, past exams at the bottom", () => {
  const names = sortExams(EXAMS, new Date(2027, 0, 12)).map((e) => e.name);
  assert.deepStrictEqual(names, ["BI", "ML", "RCR", "RO", "HPC", "Rédaction", "Modélisation"]);
});

test("progress is capped at the goal", () => {
  assert.strictEqual(progress(5 * 60 * MIN, 10), 0.5);
  assert.strictEqual(progress(20 * 60 * MIN, 10), 1);
});

test("paused time is not counted", () => {
  const clock = fakeClock();
  const timer = createTimer(clock);
  timer.start("ML", 25);
  clock.advance(10);
  timer.pause();
  clock.advance(60);
  timer.start("RO", 50); // resumes the same session
  clock.advance(5);
  assert.deepStrictEqual(timer.stop(), { exam: "ML", ms: 15 * MIN });
  assert.strictEqual(timer.stop(), null);
});

test("a session finishes once and never exceeds its length", () => {
  const clock = fakeClock();
  const timer = createTimer(clock);
  timer.start("BI", 50);
  clock.advance(49);
  assert.strictEqual(timer.tick(), null);
  clock.advance(30);
  assert.deepStrictEqual(timer.tick(), { exam: "BI", ms: 50 * MIN });
  assert.strictEqual(timer.tick(), null);
});
