const express = require("express");
const { createSale, getSales } = require("../controllers/salesController");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router
  .route("/")
  .post(protect, allowRoles("admin", "manager"), asyncHandler(createSale))
  .get(protect, allowRoles("admin", "manager"), asyncHandler(getSales));

module.exports = router;
