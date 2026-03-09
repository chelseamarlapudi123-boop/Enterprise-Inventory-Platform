const express = require("express");
const { getBranchForecast } = require("../controllers/forecastController");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.get("/:branchId", protect, allowRoles("admin", "manager"), asyncHandler(getBranchForecast));

module.exports = router;
