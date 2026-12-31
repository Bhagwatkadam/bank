const mongoose = require("mongoose");

const balanceAdjustmentSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      maxlength: 110,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      immutable: true,
    },
    direction: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
      immutable: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
      immutable: true,
    },
    balanceBeforeMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
      immutable: true,
    },
    balanceAfterMinor: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
      immutable: true,
    },
    currency: {
      type: String,
      required: true,
      match: /^[A-Z]{3}$/,
      immutable: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      immutable: true,
    },
  },
  { timestamps: true, collection: "balanceAdjustments" },
);

balanceAdjustmentSchema.index({ accountId: 1, createdAt: -1 });
balanceAdjustmentSchema.index({ initiatedBy: 1, createdAt: -1 });

module.exports = mongoose.model("BalanceAdjustment", balanceAdjustmentSchema);
