const test = require("node:test");
const assert = require("node:assert");
const { formatToday } = require("./date.js");

test("formats the date of a fake clock", () => {
  const text = formatToday(new Date(2026, 11, 29, 23, 59));
  assert.match(text, /Tuesday/);
  assert.match(text, /29 December 2026/);
});
