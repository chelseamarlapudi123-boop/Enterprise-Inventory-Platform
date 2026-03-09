const express = require("express");
const {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
} = require("../controllers/branchController");
const { protect, allowAdmin } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router
  .route("/")
  .post(protect, allowAdmin, asyncHandler(createBranch))
  .get(protect, allowAdmin, asyncHandler(getBranches));

router
  .route("/:id")
  .get(protect, allowAdmin, asyncHandler(getBranchById))
  .put(protect, allowAdmin, asyncHandler(updateBranch))
  .delete(protect, allowAdmin, asyncHandler(deleteBranch));

module.exports = router;
