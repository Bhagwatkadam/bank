const Account = require("../models/Account");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ROLES } = require("../utils/roles");

function isStaff(user) {
  return user.role === ROLES.ADMIN || user.role === ROLES.SUPER_ADMIN;
}

async function createAccount(req, res) {
  const body = req.body || {};
  const ownerId = body.ownerId;
  if (ownerId && !isStaff(req.user)) {
    throw new AppError("Only bank staff can open an account for another user", 403);
  }

  if (ownerId && !(await User.exists({ _id: ownerId, status: "active" }))) {
    throw new AppError("Active account owner not found", 404);
  }

  const account = await Account.create({
    ownerId: ownerId || req.user._id,
    type: body.type || "checking",
    currency: body.currency || "USD",
  });

  res.status(201).json({ account });
}

async function listAccounts(req, res) {
  const filter = isStaff(req.user) ? {} : { ownerId: req.user._id };
  const accounts = await Account.find(filter)
    .populate("ownerId", "name email")
    .sort({ createdAt: -1 });

  res.json({ accounts });
}

async function getAccount(req, res) {
  const account = await Account.findById(req.params.accountId).populate(
    "ownerId",
    "name email",
  );
  if (!account) {
    throw new AppError("Account not found", 404);
  }

  if (!isStaff(req.user) && account.ownerId._id.toString() !== req.user._id.toString()) {
    throw new AppError("You cannot access this account", 403);
  }

  res.json({ account });
}

module.exports = { createAccount, listAccounts, getAccount };
