const mongoose = require("mongoose");
const Account = require("../models/Account");
const BalanceAdjustment = require("../models/BalanceAdjustment");
const AppError = require("../utils/AppError");
const { toMinorUnits } = require("../utils/money");

const MAX_SAFE_BALANCE = Number.MAX_SAFE_INTEGER;

function isObjectId(value) {
  return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
}

function isTransactionUnsupported(error) {
  return /transaction numbers are only allowed|transaction support is not available|transactions? (?:are|is) not supported|topology does not support sessions|replica set.*required/i.test(
    error.message || "",
  );
}

function isSameAdjustment(adjustment, userId, accountId, direction, amountMinor, description) {
  return (
    adjustment.initiatedBy.toString() === userId.toString() &&
    adjustment.accountId.toString() === accountId &&
    adjustment.direction === direction &&
    adjustment.amountMinor === amountMinor &&
    adjustment.description === description
  );
}

function getBalanceAfter(balanceBeforeMinor, direction, amountMinor) {
  const balanceAfterMinor =
    direction === "credit"
      ? balanceBeforeMinor + amountMinor
      : balanceBeforeMinor - amountMinor;
  if (direction === "credit" && balanceAfterMinor > MAX_SAFE_BALANCE) {
    throw new AppError("Credit would exceed the supported balance range", 400);
  }
  if (direction === "debit" && balanceAfterMinor < 0) {
    throw new AppError("Debit would exceed the available balance", 400);
  }
  return balanceAfterMinor;
}

function assertAdjustableAccount(account) {
  if (!account) {
    throw new AppError("Account not found", 404);
  }
  if (account.status !== "active") {
    throw new AppError("Only active accounts can be adjusted", 400);
  }
  if (!Number.isSafeInteger(account.balanceMinor) || account.balanceMinor < 0) {
    throw new AppError("Account balance is outside the supported range", 409);
  }
}

async function replayAdjustment(res, adjustment, accountId) {
  const account = await Account.findById(accountId).populate("ownerId", "name email");
  if (!account) {
    throw new AppError("Account not found", 404);
  }
  return res.status(200).json({ account, adjustment });
}

async function adjustBalanceWithoutTransaction({
  accountId,
  reference,
  initiatedBy,
  direction,
  amountMinor,
  description,
}) {
  const account = await Account.findById(accountId);
  assertAdjustableAccount(account);

  const balanceBeforeMinor = account.balanceMinor;
  const balanceAfterMinor = getBalanceAfter(
    balanceBeforeMinor,
    direction,
    amountMinor,
  );
  const balanceVersion = account.balanceVersion || 0;
  const updatedAccount = await Account.findOneAndUpdate(
    {
      _id: account._id,
      status: "active",
      balanceMinor: balanceBeforeMinor,
      balanceVersion: { $in: [null, balanceVersion] },
    },
    {
      $set: { balanceMinor: balanceAfterMinor },
      $inc: { balanceVersion: 1 },
    },
    { new: true, runValidators: true },
  );
  if (!updatedAccount) {
    throw new AppError("Account balance changed; reload and try again", 409);
  }

  let adjustment;
  try {
    adjustment = await BalanceAdjustment.create({
      reference,
      initiatedBy,
      accountId: account._id,
      direction,
      amountMinor,
      balanceBeforeMinor,
      balanceAfterMinor,
      currency: account.currency,
      description,
    });
  } catch (error) {
    const rollback = await Account.updateOne(
      {
        _id: account._id,
        status: "active",
        balanceMinor: balanceAfterMinor,
        balanceVersion: balanceVersion + 1,
      },
      {
        $set: {
          balanceMinor: balanceBeforeMinor,
          balanceVersion,
        },
      },
    );
    if (rollback.matchedCount !== 1) {
      throw new AppError(
        "Balance changed, but its history could not be saved and a safe rollback was not possible. Reconcile this account before retrying.",
        500,
      );
    }
    throw error;
  }

  return { adjustment, account: updatedAccount };
}

async function adjustBalance(req, res) {
  const accountId = req.params.accountId;
  const body = req.body || {};
  const { direction } = body;

  if (!isObjectId(accountId)) {
    throw new AppError("Invalid account ID", 400);
  }
  if (!["credit", "debit"].includes(direction)) {
    throw new AppError("Direction must be credit or debit", 400);
  }
  if (typeof body.description !== "string" || !body.description.trim()) {
    throw new AppError("A reason for the balance adjustment is required", 400);
  }
  const description = body.description.trim();
  if (description.length > 500) {
    throw new AppError("Adjustment reason must be 500 characters or fewer", 400);
  }

  const amountMinor = toMinorUnits(body.amount);
  const idempotencyKey = req.get("Idempotency-Key");
  if (
    typeof idempotencyKey !== "string" ||
    !/^[A-Za-z0-9._:-]{8,100}$/.test(idempotencyKey)
  ) {
    throw new AppError("Idempotency-Key header must be 8-100 safe characters", 400);
  }

  const normalizedAccountId = accountId.toLowerCase();
  const reference = `ADJ-${idempotencyKey}`;
  const existing = await BalanceAdjustment.findOne({ reference });
  if (existing) {
    if (
      !isSameAdjustment(
        existing,
        req.user._id,
        normalizedAccountId,
        direction,
        amountMinor,
        description,
      )
    ) {
      throw new AppError("Idempotency key was already used for a different adjustment", 409);
    }
    return replayAdjustment(res, existing, normalizedAccountId);
  }

  const session = await mongoose.startSession();
  let adjustment;

  try {
    await session.withTransaction(async () => {
      const account = await Account.findById(normalizedAccountId).session(session);
      assertAdjustableAccount(account);
      const balanceAfterMinor = getBalanceAfter(
        account.balanceMinor,
        direction,
        amountMinor,
      );

      const result = await Account.updateOne(
        {
          _id: account._id,
          status: "active",
          balanceMinor: account.balanceMinor,
        },
        {
          $set: { balanceMinor: balanceAfterMinor },
          $inc: { balanceVersion: 1 },
        },
        { session },
      );
      if (result.matchedCount !== 1) {
        throw new AppError("Account balance changed; reload and try again", 409);
      }

      [adjustment] = await BalanceAdjustment.create(
        [
          {
            reference,
            initiatedBy: req.user._id,
            accountId: account._id,
            direction,
            amountMinor,
            balanceBeforeMinor: account.balanceMinor,
            balanceAfterMinor,
            currency: account.currency,
            description,
          },
        ],
        { session },
      );
    });
  } catch (error) {
    if (isTransactionUnsupported(error)) {
      const result = await adjustBalanceWithoutTransaction({
        accountId: normalizedAccountId,
        reference,
        initiatedBy: req.user._id,
        direction,
        amountMinor,
        description,
      });
      const account = await Account.findById(result.account._id).populate(
        "ownerId",
        "name email",
      );
      return res.status(201).json({ account, adjustment: result.adjustment });
    }
    if (error.code === 11000) {
      const replay = await BalanceAdjustment.findOne({ reference });
      if (replay) {
        if (
          !isSameAdjustment(
            replay,
            req.user._id,
            normalizedAccountId,
            direction,
            amountMinor,
            description,
          )
        ) {
          throw new AppError("Idempotency key was already used for a different adjustment", 409);
        }
        return replayAdjustment(res, replay, normalizedAccountId);
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }

  const account = await Account.findById(normalizedAccountId).populate(
    "ownerId",
    "name email",
  );
  res.status(201).json({ account, adjustment });
}

module.exports = { adjustBalance };
