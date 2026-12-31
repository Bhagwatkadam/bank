const mongoose = require("mongoose");
const Account = require("../models/Account");
const BalanceAdjustment = require("../models/BalanceAdjustment");
const PaymentHistory = require("../models/PaymentHistory");
const AppError = require("../utils/AppError");
const { toMinorUnits } = require("../utils/money");

const MAX_SAFE_BALANCE = Number.MAX_SAFE_INTEGER;

function isObjectId(value) {
  return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
}

function isSameTransfer(payment, userId, fromAccountId, toAccountId, amountMinor) {
  return (
    payment.initiatedBy.toString() === userId.toString() &&
    payment.fromAccountId.toString() === fromAccountId &&
    payment.toAccountId.toString() === toAccountId &&
    payment.amountMinor === amountMinor
  );
}

async function transfer(req, res) {
  const body = req.body || {};
  const { fromAccountId, toAccountId } = body;
  const amountMinor = toMinorUnits(body.amount);
  const reference = req.get("Idempotency-Key");

  if (!isObjectId(fromAccountId) || !isObjectId(toAccountId)) {
    throw new AppError("Valid source and destination account IDs are required", 400);
  }
  const sourceId = fromAccountId.toLowerCase();
  const destinationId = toAccountId.toLowerCase();
  if (sourceId === destinationId) {
    throw new AppError("Source and destination accounts must be different", 400);
  }
  if (
    typeof reference !== "string" ||
    !/^[A-Za-z0-9._:-]{8,100}$/.test(reference)
  ) {
    throw new AppError("Idempotency-Key header must be 8-100 safe characters", 400);
  }

  const existing = await PaymentHistory.findOne({ reference });
  if (existing) {
    if (
      !isSameTransfer(
        existing,
        req.user._id,
        sourceId,
        destinationId,
        amountMinor,
      )
    ) {
      throw new AppError("Idempotency key was already used for a different transfer", 409);
    }
    return res.status(200).json({ payment: existing });
  }

  const session = await mongoose.startSession();
  let payment;

  try {
    await session.withTransaction(async () => {
      const source = await Account.findOne({
        _id: sourceId,
        ownerId: req.user._id,
      }).session(session);
      if (!source) {
        throw new AppError("Source account not found", 404);
      }

      const destination = await Account.findById(destinationId).session(session);
      if (!destination) {
        throw new AppError("Destination account not found", 404);
      }
      if (source.status !== "active" || destination.status !== "active") {
        throw new AppError("Both accounts must be active", 400);
      }
      if (source.currency !== destination.currency) {
        throw new AppError("Transfers require matching account currencies", 400);
      }
      if (
        !Number.isSafeInteger(source.balanceMinor) ||
        !Number.isSafeInteger(destination.balanceMinor)
      ) {
        throw new AppError("Account balance is outside the supported range", 409);
      }
      if (source.balanceMinor < amountMinor) {
        throw new AppError("Insufficient funds", 400);
      }
      if (destination.balanceMinor > MAX_SAFE_BALANCE - amountMinor) {
        throw new AppError("Destination balance would exceed the supported range", 400);
      }

      const debit = await Account.updateOne(
        {
          _id: source._id,
          ownerId: req.user._id,
          status: "active",
          balanceMinor: { $gte: amountMinor },
        },
        { $inc: { balanceMinor: -amountMinor, balanceVersion: 1 } },
        { session },
      );
      if (debit.matchedCount !== 1) {
        throw new AppError("Insufficient funds or source account is unavailable", 400);
      }

      const credit = await Account.updateOne(
        {
          _id: destination._id,
          status: "active",
          currency: source.currency,
          balanceMinor: { $lte: MAX_SAFE_BALANCE - amountMinor },
        },
        { $inc: { balanceMinor: amountMinor, balanceVersion: 1 } },
        { session },
      );
      if (credit.matchedCount !== 1) {
        throw new AppError("Destination account is unavailable", 409);
      }

      [payment] = await PaymentHistory.create(
        [
          {
            reference,
            initiatedBy: req.user._id,
            fromAccountId: source._id,
            toAccountId: destination._id,
            type: "transfer",
            amountMinor,
            currency: source.currency,
            status: "completed",
            description:
              typeof body.description === "string"
                ? body.description.trim().slice(0, 500)
                : undefined,
          },
        ],
        { session },
      );
    });
  } catch (error) {
    if (error.code === 11000) {
      const replay = await PaymentHistory.findOne({ reference });
      if (
        replay &&
        isSameTransfer(
          replay,
          req.user._id,
          sourceId,
          destinationId,
          amountMinor,
        )
      ) {
        return res.status(200).json({ payment: replay });
      }
      if (replay) {
        throw new AppError("Idempotency key was already used for a different transfer", 409);
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }

  res.status(201).json({ payment });
}

async function listAccountPayments(req, res) {
  const { accountId } = req.params;
  if (!isObjectId(accountId)) {
    throw new AppError("Invalid account ID", 400);
  }

  const account = await Account.findById(accountId);
  if (!account) {
    throw new AppError("Account not found", 404);
  }

  const isStaff = ["admin", "superAdmin"].includes(req.user.role);
  if (!isStaff && account.ownerId.toString() !== req.user._id.toString()) {
    throw new AppError("You cannot access this account's payment history", 403);
  }

  const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError("limit must be an integer from 1 to 100", 400);
  }

  const [payments, adjustments] = await Promise.all([
    PaymentHistory.find({
      $or: [{ fromAccountId: account._id }, { toAccountId: account._id }],
    })
      .populate("initiatedBy", "name email")
      .populate("fromAccountId", "accountNumber type")
      .populate("toAccountId", "accountNumber type")
      .sort({ createdAt: -1 })
      .limit(limit),
    BalanceAdjustment.find({ accountId: account._id })
      .populate("initiatedBy", "name email")
      .populate("accountId", "accountNumber type")
      .sort({ createdAt: -1 })
      .limit(limit),
  ]);

  res.json({ payments, adjustments });
}

module.exports = { transfer, listAccountPayments };
