// Temporary test that fails on purpose to check that CI shows the failure (US22 QA).
const { test } = require("node:test");
const assert = require("node:assert");
test("deliberate failure for the CI QA check", () => {
  assert.strictEqual(1 + 1, 3);
});
