const jwt = require("jsonwebtoken");
const Account = require("../models/Account");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ROLES } = require("../utils/roles");

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

function createToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
}

async function register(req, res) {
  const { name, email, password } = req.body || {};
  if (typeof name !== "string" || !name.trim()) {
    throw new AppError("Name is required", 400);
  }
  if (typeof email !== "string" || !email.trim()) {
    throw new AppError("Email is required", 400);
  }
  if (typeof password !== "string" || password.length < 10) {
    throw new AppError("Password must be at least 10 characters", 400);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: password,
    role: ROLES.USER,
  });
  let account;
  try {
    account = await Account.create({
      ownerId: user._id,
      type: "checking",
      currency: "USD",
    });
  } catch (error) {
    try {
      const cleanup = await User.deleteOne({ _id: user._id });
      if (cleanup.deletedCount !== 1) {
        throw new Error("The incomplete signup user could not be removed");
      }
    } catch (cleanupError) {
      console.error("Failed to roll back incomplete signup:", cleanupError);
      throw new AppError(
        "Account setup failed and signup could not be completed. Contact support.",
        500,
      );
    }
    throw error;
  }

  res
    .status(201)
    .json({ user: publicUser(user), account, token: createToken(user) });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+passwordHash",
  );
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }
  if (user.status !== "active") {
    const isPlaygroundSuperAdmin =
      user.role === ROLES.SUPER_ADMIN &&
      user.passwordHash === "!disabled-playground-fixture!";
    if (isPlaygroundSuperAdmin) {
      throw new AppError(
        "No password is set for the sample super admin. Set SUPER_ADMIN_PASSWORD in nodejs/.env, then run npm run seed:superadmin from nodejs.",
        403,
      );
    }
    throw new AppError("User account is disabled", 403);
  }
  if (!(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }

  res.json({ user: publicUser(user), token: createToken(user) });
}

module.exports = { register, login, publicUser, createToken };
