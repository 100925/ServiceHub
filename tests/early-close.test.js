const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/early-close");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  assert.deepEqual(view.run(context(state, history)), []);
  state.jobs[4].status = "Completed";
  const results = view.run(context(state, history));
  assert.deepEqual(results[0][0], 5);
});
