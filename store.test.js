const test = require("node:test");
const assert = require("node:assert");
const { KEY, load, add, totals, lastWeek } = require("./store.js");

function fakeStorage(initial) {
  const data = new Map(initial === undefined ? [] : [[KEY, initial]]);
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, v) };
}
const session = (exam, ms, ...date) => ({ exam, ms, end: new Date(...date).getTime() });

test("saved sessions load again", () => {
  const storage = fakeStorage();
  add(storage, session("ML", 1000, 2026, 11, 29));
  add(storage, session("ML", 500, 2026, 11, 29));
  assert.deepStrictEqual(totals(load(storage)), { ML: 1500 });
});

test("missing, broken or blocked data does not crash", () => {
  assert.deepStrictEqual(load(fakeStorage()), []);
  assert.deepStrictEqual(load(fakeStorage("{oops")), []);
  assert.deepStrictEqual(load(fakeStorage('[null,{"exam":3}]')), []);
  assert.deepStrictEqual(load({ getItem() { throw new Error("blocked"); } }), []);
});

test("broken data is backed up before being replaced", () => {
  const storage = fakeStorage("{oops");
  add(storage, session("BI", 1000, 2026, 11, 29));
  assert.strictEqual(storage.getItem(KEY + ".backup"), "{oops");
  assert.strictEqual(load(storage).length, 1);
});

test("week holds the last 7 days only", () => {
  const sessions = [session("RO", 1, 2026, 11, 22), session("RO", 2, 2026, 11, 23), session("BI", 3, 2026, 11, 29, 1)];
  const week = lastWeek(sessions, new Date(2026, 11, 29, 23));
  assert.strictEqual(week.length, 7);
  assert.deepStrictEqual(week[0].totals, { RO: 2 });
  assert.deepStrictEqual(week[6].totals, { BI: 3 });
});
