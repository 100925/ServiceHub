const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/rating-check");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  assert.deepEqual(view.run(context(state, history)), []);
  state.jobs[4].rating = 6;
  const results = view.run(context(state, history));
  assert.deepEqual(results.length, 2);
});
