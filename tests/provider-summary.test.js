const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/provider-summary");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  const results = view.run(context(state, history));
  assert.ok(results.every((row) => row.length === view.columns.length));
  assert.deepEqual(results[0].slice(1), [1000, 1000, 2000]);
});
