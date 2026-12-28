const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/weekday");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  const results = view.run(context(state, history));
  assert.ok(results.every((row) => row.length === view.columns.length));
  assert.deepEqual(
    results.reduce((n, r) => n + r[1], 0),
    6,
  );
});
