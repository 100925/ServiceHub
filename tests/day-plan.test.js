const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/day-plan");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  const results = view.run(context(state, history));
  assert.ok(results.every((row) => row.length === view.columns.length));
  assert.deepEqual(
    results.map((r) => r[0]),
    ["#5", "#6"],
  );
});
