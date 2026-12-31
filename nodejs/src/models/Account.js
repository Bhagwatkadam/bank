const { randomInt } = require("node:crypto");
const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    accountNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["checking", "savings", "business"],
      required: true,
      default: "checking",
    },
    currency: {
      type: String,
      required: true,
      match: /^[A-Z]{3}$/,
      default: "USD",
    },
    balanceMinor: {
      type: Number,
      required: true,
      min: 0,
      max: Number.MAX_SAFE_INTEGER,
      validate: Number.isSafeInteger,
      default: 0,
    },
    balanceVersion: {
      type: Number,
      min: 0,
      validate: Number.isSafeInteger,
      default: 0,
    },
    status: {
      type: String,
      enum: ["active", "frozen", "closed"],
      required: true,
      default: "active",
    },
  },
  { timestamps: true, collection: "accounts" },
);

accountSchema.index({ ownerId: 1, createdAt: -1 });

accountSchema.pre("validate", function assignAccountNumber() {
  if (!this.accountNumber) {
    this.accountNumber = String(randomInt(100000000000, 1000000000000));
  }
});

module.exports = mongoose.model("Account", accountSchema);
