const AppError = require("./AppError");

function toMinorUnits(amount) {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-8
  ) {
    throw new AppError("Amount must be positive with up to 2 decimal places", 400);
  }

  const amountMinor = Math.round(amount * 100);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new AppError("Amount is too large", 400);
  }

  return amountMinor;
}

module.exports = { toMinorUnits };
