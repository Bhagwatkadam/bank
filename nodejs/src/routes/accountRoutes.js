const express = require("express");
const accountController = require("../controllers/accountController");
const balanceAdjustmentController = require("../controllers/balanceAdjustmentController");
const paymentController = require("../controllers/paymentController");
const { authenticate, authorize } = require("../middleware/auth");
const { ROLES } = require("../utils/roles");

const router = express.Router();

router.use(authenticate);
router.post("/", accountController.createAccount);
router.get("/", accountController.listAccounts);
router.patch(
  "/:accountId/balance",
  authorize(ROLES.SUPER_ADMIN),
  balanceAdjustmentController.adjustBalance,
);
router.get("/:accountId/payments", paymentController.listAccountPayments);
router.get("/:accountId", accountController.getAccount);

module.exports = router;
