const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/terminal");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  assert.deepEqual(view.run(context(state, history)), []);
  history.push({ ...history.at(-1), status: "Pending" });
  const results = view.run(context(state, history));
  assert.deepEqual(results[0].slice(0, 3), [3, "Cancelled", "Pending"]);
});
