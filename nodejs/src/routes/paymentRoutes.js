const express = require("express");
const paymentController = require("../controllers/paymentController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);
router.post("/transfers", paymentController.transfer);

module.exports = router;
