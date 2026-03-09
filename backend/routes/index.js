const express = require("express");
const authRoutes = require("./authRoutes");
const branchRoutes = require("./branchRoutes");
const productRoutes = require("./productRoutes");
const inventoryRoutes = require("./inventoryRoutes");
const salesRoutes = require("./salesRoutes");
const forecastRoutes = require("./forecastRoutes");
const liveRoutes = require("./liveRoutes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/branches", branchRoutes);
router.use("/products", productRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/sales", salesRoutes);
router.use("/forecast", forecastRoutes);
router.use("/live", liveRoutes);

module.exports = router;
