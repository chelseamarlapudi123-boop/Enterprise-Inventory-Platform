const Sale = require("../models/Sale");
const Inventory = require("../models/Inventory");
const Branch = require("../models/Branch");
const Product = require("../models/Product");
const { logStockMovement } = require("../services/stockMovementService");

const createSale = async (req, res) => {
  const { product, branch, quantitySold, date } = req.body;
  const branchId = req.user.role === "manager" ? req.user.branch : branch;

  if (!product || !branchId || quantitySold === undefined) {
    return res.status(400).json({ message: "product, branch and quantitySold are required" });
  }
  if (Number(quantitySold) <= 0) {
    return res.status(400).json({ message: "quantitySold must be greater than 0" });
  }

  const [productExists, branchExists] = await Promise.all([
    Product.findById(product),
    Branch.findById(branchId),
  ]);
  if (!productExists) {
    return res.status(404).json({ message: "Product not found" });
  }
  if (!branchExists) {
    return res.status(404).json({ message: "Branch not found" });
  }

  const inventory = await Inventory.findOne({ branch: branchId, product });
  if (!inventory) {
    return res.status(400).json({ message: "Inventory record not found for branch/product" });
  }
  if (inventory.quantity < Number(quantitySold)) {
    return res.status(400).json({ message: "Insufficient stock for sale" });
  }

  inventory.quantity -= Number(quantitySold);
  inventory.lastUpdated = new Date();
  await inventory.save();

  const sale = await Sale.create({
    product,
    branch: branchId,
    quantitySold: Number(quantitySold),
    date: date || new Date(),
  });

  const populated = await Sale.findById(sale._id)
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier");

  await logStockMovement({
    type: "sale",
    product,
    branch: branchId,
    quantity: Number(quantitySold),
    message: `- ${Number(quantitySold)} ${populated.product?.productName || "item"} sold in ${
      populated.branch?.branchName || "branch"
    }`,
  });

  return res.status(201).json({
    message: "Sale recorded and inventory updated",
    sale: populated,
  });
};

const getSales = async (req, res) => {
  const filter = {};
  if (req.user.role === "manager") {
    filter.branch = req.user.branch;
  } else if (req.query.branchId) {
    filter.branch = req.query.branchId;
  }

  const sales = await Sale.find(filter)
    .sort({ date: -1 })
    .limit(Number(req.query.limit) || 200)
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier");

  const enriched = sales.map((sale) => ({
    ...sale.toObject(),
    salesValue: Number((sale.quantitySold * (sale.product?.price || 0)).toFixed(2)),
  }));

  return res.status(200).json(enriched);
};

module.exports = { createSale, getSales };
