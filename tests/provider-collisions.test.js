const test = require("node:test");
const assert = require("node:assert/strict");
const view = require("../extensions/provider-collisions");
const { context } = require("../insights");
test(view.title, () => {
  const { state, history } = require("../support/scenario")();
  assert.deepEqual(view.run(context(state, history)), []);
  state.catalog[1].provider = "Asha";
  const results = view.run(context(state, history));
  assert.deepEqual(results[0][2], "5, 6");
});
