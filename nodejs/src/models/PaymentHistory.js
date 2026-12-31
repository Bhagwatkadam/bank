const mongoose = require("mongoose");

const paymentHistorySchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      maxlength: 100,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    fromAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      immutable: true,
    },
    toAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ["transfer"],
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
    currency: {
      type: String,
      required: true,
      match: /^[A-Z]{3}$/,
      immutable: true,
    },
    status: {
      type: String,
      enum: ["completed", "reversed"],
      default: "completed",
      required: true,
    },
    description: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true, collection: "paymentHistory" },
);

paymentHistorySchema.index({ fromAccountId: 1, createdAt: -1 });
paymentHistorySchema.index({ toAccountId: 1, createdAt: -1 });
paymentHistorySchema.index({ initiatedBy: 1, createdAt: -1 });

module.exports = mongoose.model("PaymentHistory", paymentHistorySchema);
