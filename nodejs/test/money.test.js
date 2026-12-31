const test = require("node:test");
const assert = require("node:assert/strict");
const { toMinorUnits } = require("../src/utils/money");

test("converts positive decimal amounts to minor units", () => {
  assert.equal(toMinorUnits(12), 1200);
  assert.equal(toMinorUnits(12.34), 1234);
});

test("rejects amounts that cannot safely represent currency minor units", () => {
  assert.throws(() => toMinorUnits(0), /Amount must be positive/);
  assert.throws(() => toMinorUnits(-1), /Amount must be positive/);
  assert.throws(() => toMinorUnits(1.001), /Amount must be positive/);
});
