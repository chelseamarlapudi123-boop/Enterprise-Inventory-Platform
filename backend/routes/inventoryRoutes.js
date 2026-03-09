const express = require("express");
const {
  addStock,
  updateStock,
  transferStock,
  getInventoryByBranch,
} = require("../controllers/inventoryController");
const { protect, allowAdmin, allowRoles } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.post("/add", protect, allowAdmin, asyncHandler(addStock));
router.put("/update", protect, allowAdmin, asyncHandler(updateStock));
router.post("/transfer", protect, allowAdmin, asyncHandler(transferStock));
router.get("/branch/:branchId", protect, allowRoles("admin", "manager"), asyncHandler(getInventoryByBranch));

module.exports = router;
