const express = require("express");
const { getLiveInventory } = require("../controllers/liveController");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/inventory", protect, allowRoles("admin", "manager"), asyncHandler(getLiveInventory));

module.exports = router;
