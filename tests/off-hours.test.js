const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/off-hours");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  assert.deepEqual(view.run(context(state, history)), []);
  state.jobs[4].appointment = "2030-01-01T12:00";
  const results = view.run(context(state, history));
  assert.deepEqual(results[0][2], "12:00");
});
