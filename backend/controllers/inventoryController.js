const Inventory = require("../models/Inventory");
const Branch = require("../models/Branch");
const Product = require("../models/Product");
const { logStockMovement } = require("../services/stockMovementService");

const addStock = async (req, res) => {
  const { branch, product, quantity } = req.body;

  if (!branch || !product || quantity === undefined) {
    return res.status(400).json({ message: "branch, product and quantity are required" });
  }
  if (Number(quantity) <= 0) {
    return res.status(400).json({ message: "quantity must be greater than 0" });
  }

  const [branchExists, productExists] = await Promise.all([
    Branch.findById(branch),
    Product.findById(product),
  ]);
  if (!branchExists) {
    return res.status(404).json({ message: "Branch not found" });
  }
  if (!productExists) {
    return res.status(404).json({ message: "Product not found" });
  }

  const item = await Inventory.findOneAndUpdate(
    { branch, product },
    {
      $inc: { quantity: Number(quantity) },
      $set: { lastUpdated: new Date() },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  )
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier");

  await logStockMovement({
    type: "add",
    product,
    branch,
    quantity: Number(quantity),
    message: `+ ${Number(quantity)} ${item.product?.productName || "item"} added to ${
      item.branch?.branchName || "branch"
    }`,
  });

  res.status(200).json(item);
};

const updateStock = async (req, res) => {
  const { branch, product, quantity } = req.body;
  if (!branch || !product || quantity === undefined) {
    return res.status(400).json({ message: "branch, product and quantity are required" });
  }
  if (Number(quantity) < 0) {
    return res.status(400).json({ message: "quantity cannot be negative" });
  }

  const item = await Inventory.findOneAndUpdate(
    { branch, product },
    { branch, product, quantity: Number(quantity), lastUpdated: new Date() },
    {
      new: true,
      runValidators: true,
    }
  )
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier");

  if (!item) {
    return res.status(404).json({ message: "Inventory record not found" });
  }

  await logStockMovement({
    type: "update",
    product,
    branch,
    quantity: Number(quantity),
    message: `Stock updated: ${item.product?.productName || "item"} in ${
      item.branch?.branchName || "branch"
    } now has ${Number(quantity)} units`,
  });

  res.status(200).json(item);
};

const transferStock = async (req, res) => {
  const { product, sourceBranch, destinationBranch, quantity } = req.body;
  if (!product || !sourceBranch || !destinationBranch || quantity === undefined) {
    return res
      .status(400)
      .json({ message: "product, sourceBranch, destinationBranch and quantity are required" });
  }
  if (sourceBranch === destinationBranch) {
    return res.status(400).json({ message: "sourceBranch and destinationBranch must be different" });
  }
  if (Number(quantity) <= 0) {
    return res.status(400).json({ message: "quantity must be greater than 0" });
  }

  const [productExists, sourceBranchExists, destinationBranchExists] = await Promise.all([
    Product.findById(product),
    Branch.findById(sourceBranch),
    Branch.findById(destinationBranch),
  ]);

  if (!productExists) {
    return res.status(404).json({ message: "Product not found" });
  }
  if (!sourceBranchExists) {
    return res.status(404).json({ message: "Source branch not found" });
  }
  if (!destinationBranchExists) {
    return res.status(404).json({ message: "Destination branch not found" });
  }

  const [source, destination] = await Promise.all([
    Inventory.findOne({ branch: sourceBranch, product }),
    Inventory.findOne({ branch: destinationBranch, product }),
  ]);

  if (!source) {
    return res.status(404).json({ message: "Source inventory record not found" });
  }
  if (source.quantity < Number(quantity)) {
    return res.status(400).json({ message: "Insufficient stock in source branch" });
  }

  source.quantity -= Number(quantity);
  source.lastUpdated = new Date();
  await source.save();

  if (destination) {
    destination.quantity += Number(quantity);
    destination.lastUpdated = new Date();
    await destination.save();
  } else {
    await Inventory.create({
      branch: destinationBranch,
      product,
      quantity: Number(quantity),
      lastUpdated: new Date(),
    });
  }

  const [updatedSource, updatedDestination] = await Promise.all([
    Inventory.findById(source._id)
      .populate("branch", "branchName location contactNumber")
      .populate("product", "productId productName category price supplier"),
    Inventory.findOne({ branch: destinationBranch, product })
      .populate("branch", "branchName location contactNumber")
      .populate("product", "productId productName category price supplier"),
  ]);

  await logStockMovement({
    type: "transfer",
    product,
    sourceBranch,
    destinationBranch,
    quantity: Number(quantity),
    message: `→ ${Number(quantity)} ${updatedSource.product?.productName || "item"} transferred from ${
      updatedSource.branch?.branchName || "source"
    } to ${updatedDestination.branch?.branchName || "destination"}`,
  });

  res.status(200).json({
    message: "Stock transferred successfully",
    source: updatedSource,
    destination: updatedDestination,
  });
};

const getInventoryByBranch = async (req, res) => {
  const { branchId } = req.params;
  if (req.user.role === "manager" && String(req.user.branch) !== String(branchId)) {
    return res.status(403).json({ message: "Forbidden: managers can only access assigned branch" });
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(404).json({ message: "Branch not found" });
  }

  const items = await Inventory.find({ branch: branchId })
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier");

  res.status(200).json(items);
};

module.exports = {
  addStock,
  updateStock,
  transferStock,
  getInventoryByBranch,
};
