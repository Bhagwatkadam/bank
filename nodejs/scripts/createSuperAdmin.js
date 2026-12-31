require("dotenv").config();

const connectDatabase = require("../src/config/database");
const User = require("../src/models/User");
const { ROLES } = require("../src/utils/roles");

async function createSuperAdmin() {
  const { SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;
  if (!SUPER_ADMIN_NAME || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) {
    throw new Error(
      "SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD are required",
    );
  }
  if (SUPER_ADMIN_PASSWORD.length < 10) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 10 characters");
  }

  await connectDatabase();
  const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();
  const existingUser = await User.findOne({ email }).select("+passwordHash");
  if (existingUser) {
    const isPlaygroundFixture =
      existingUser.role === ROLES.SUPER_ADMIN &&
      existingUser.status === "disabled" &&
      existingUser.passwordHash === "!disabled-playground-fixture!";

    if (!isPlaygroundFixture) {
      throw new Error(`A user with email ${email} already exists; no changes made`);
    }

    existingUser.name = SUPER_ADMIN_NAME.trim();
    existingUser.passwordHash = SUPER_ADMIN_PASSWORD;
    existingUser.status = "active";
    await existingUser.save();
    console.log(`Activated the playground super admin: ${email}`);
    return;
  }

  await User.create({
    name: SUPER_ADMIN_NAME.trim(),
    email,
    passwordHash: SUPER_ADMIN_PASSWORD,
    role: ROLES.SUPER_ADMIN,
  });
  console.log(`Created initial super admin: ${email}`);
}

createSuperAdmin()
  .catch((error) => {
    console.error("Could not create super admin:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require("mongoose");
    await mongoose.disconnect();
  });
