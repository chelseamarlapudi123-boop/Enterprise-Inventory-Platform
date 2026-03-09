const express = require("express");
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect, allowAdmin } = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router
  .route("/")
  .post(protect, allowAdmin, asyncHandler(createProduct))
  .get(protect, allowAdmin, asyncHandler(getProducts));

router
  .route("/:id")
  .get(protect, allowAdmin, asyncHandler(getProductById))
  .put(protect, allowAdmin, asyncHandler(updateProduct))
  .delete(protect, allowAdmin, asyncHandler(deleteProduct));

module.exports = router;
