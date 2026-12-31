const express = require("express");
const userController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/auth");
const { ROLES } = require("../utils/roles");

const router = express.Router();

router.use(authenticate);
router.get("/me", userController.getCurrentUser);
router.get("/", authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), userController.listUsers);
router.post(
  "/",
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  userController.createUser,
);
router.delete(
  "/:userId",
  authorize(ROLES.SUPER_ADMIN),
  userController.deactivateUser,
);

module.exports = router;
