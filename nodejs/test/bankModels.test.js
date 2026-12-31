const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Account = require("../src/models/Account");
const BalanceAdjustment = require("../src/models/BalanceAdjustment");
const User = require("../src/models/User");
const { ROLES } = require("../src/utils/roles");

test("account model generates a 12-digit number and starts at zero", async () => {
  const account = new Account({ ownerId: new mongoose.Types.ObjectId() });
  await account.validate();

  assert.match(account.accountNumber, /^\d{12}$/);
  assert.equal(account.balanceMinor, 0);
  assert.equal(account.balanceVersion, 0);
  assert.equal(account.status, "active");
});

test("user schema permits only the three supported roles", async () => {
  const user = new User({
    name: "Taylor",
    email: "taylor@example.com",
    passwordHash: "unused-in-validation-test",
    role: ROLES.SUPER_ADMIN,
  });
  await user.validate();
  user.role = "owner";

  await assert.rejects(user.validate(), /`owner` is not a valid enum value/);
});

test("balance adjustment schema records a valid audited credit", async () => {
  const adjustment = new BalanceAdjustment({
    reference: "ADJ-test-reference",
    initiatedBy: new mongoose.Types.ObjectId(),
    accountId: new mongoose.Types.ObjectId(),
    direction: "credit",
    amountMinor: 1250,
    balanceBeforeMinor: 0,
    balanceAfterMinor: 1250,
    currency: "USD",
    description: "Opening adjustment",
  });

  await adjustment.validate();
  assert.equal(adjustment.direction, "credit");

  adjustment.direction = "set";
  await assert.rejects(adjustment.validate(), /`set` is not a valid enum value/);
});
