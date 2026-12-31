const mongoose = require("mongoose");
const Account = require("../models/Account");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ROLES } = require("../utils/roles");
const { publicUser } = require("./authController");

async function getCurrentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}

async function listUsers(req, res) {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users: users.map(publicUser) });
}

async function createUser(req, res) {
  const { name, email, password } = req.body || {};
  const role = (req.body && req.body.role) || ROLES.USER;

  if (typeof name !== "string" || !name.trim()) {
    throw new AppError("Name is required", 400);
  }
  if (typeof email !== "string" || !email.trim()) {
    throw new AppError("Email is required", 400);
  }
  if (typeof password !== "string" || password.length < 10) {
    throw new AppError("Password must be at least 10 characters", 400);
  }
  if (![ROLES.USER, ROLES.ADMIN].includes(role)) {
    throw new AppError("Only the seed process can create the initial super admin", 400);
  }
  if (role === ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError("Only a super admin can create admin users", 403);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: password,
    role,
  });
  res.status(201).json({ user: publicUser(user) });
}

async function deactivateUser(req, res) {
  const { userId } = req.params;
  if (typeof userId !== "string" || !/^[0-9a-fA-F]{24}$/.test(userId)) {
    throw new AppError("Invalid user ID", 400);
  }
  if (userId.toLowerCase() === req.user._id.toString().toLowerCase()) {
    throw new AppError("You cannot deactivate your own account", 400);
  }

  const session = await mongoose.startSession();
  let user;
  let accountIds;

  try {
    await session.withTransaction(async () => {
      user = await User.findById(userId).session(session);
      if (!user) {
        throw new AppError("User not found", 404);
      }

      const accounts = await Account.find({ ownerId: user._id })
        .select("_id")
        .session(session);
      accountIds = accounts.map((account) => account._id.toString());

      await Account.updateMany(
        { ownerId: user._id, status: { $ne: "closed" } },
        { $set: { status: "closed" } },
        { session },
      );
      user.status = "disabled";
      await user.save({ session });
    });
  } finally {
    await session.endSession();
  }

  res.json({
    user: publicUser(user),
    closedAccountIds: accountIds,
    historyPreserved: true,
  });
}

module.exports = { getCurrentUser, listUsers, createUser, deactivateUser };
