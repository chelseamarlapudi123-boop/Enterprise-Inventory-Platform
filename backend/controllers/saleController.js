const Sale = require("../models/Sale");
const Inventory = require("../models/Inventory");

const createSale = async (req, res) => {
  const { branch, product, quantity, unitPrice, soldAt } = req.body;
  const branchId = req.user.role === "manager" ? req.user.branch : branch;

  if (!branchId) {
    return res.status(400).json({ message: "Branch is required" });
  }

  const inventory = await Inventory.findOne({ branch: branchId, product });
  if (!inventory) {
    return res.status(400).json({ message: "Inventory record not found for branch/product" });
  }
  if (inventory.quantity < quantity) {
    return res.status(400).json({ message: "Insufficient stock for sale" });
  }

  inventory.quantity -= quantity;
  inventory.lastUpdated = new Date();
  await inventory.save();

  const sale = await Sale.create({
    branch: branchId,
    product,
    quantity,
    unitPrice,
    soldAt: soldAt || new Date(),
    recordedBy: req.user._id,
  });

  const populated = await Sale.findById(sale._id)
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier")
    .populate("recordedBy", "name email role");

  res.status(201).json(populated);
};

const getSales = async (req, res) => {
  const filter = {};

  if (req.user.role === "manager") {
    filter.branch = req.user.branch;
  } else if (req.query.branchId) {
    filter.branch = req.query.branchId;
  }

  const sales = await Sale.find(filter)
    .sort({ soldAt: -1 })
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier")
    .populate("recordedBy", "name email role");

  res.status(200).json(sales);
};

module.exports = {
  createSale,
  getSales,
};
