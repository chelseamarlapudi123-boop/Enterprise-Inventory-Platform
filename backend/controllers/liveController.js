const Inventory = require("../models/Inventory");
const Sale = require("../models/Sale");
const StockMovement = require("../models/StockMovement");

const getLiveInventory = async (req, res) => {
  const requestedBranchId = req.query.branchId || "all";
  const isManager = req.user.role === "manager";

  const branchFilter = {};
  if (isManager) {
    branchFilter.branch = req.user.branch;
  } else if (requestedBranchId !== "all") {
    branchFilter.branch = requestedBranchId;
  }

  const inventoryRows = await Inventory.find(branchFilter)
    .populate("branch", "branchName location contactNumber")
    .populate("product", "productId productName category price supplier")
    .sort({ lastUpdated: -1 });

  const inventoryIds = new Set(inventoryRows.map((row) => String(row.branch?._id || row.branch)));

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const salesFilter = { date: { $gte: todayStart } };
  if (isManager) {
    salesFilter.branch = req.user.branch;
  } else if (requestedBranchId !== "all") {
    salesFilter.branch = requestedBranchId;
  }

  const salesToday = await Sale.aggregate([
    { $match: salesFilter },
    { $group: { _id: null, total: { $sum: "$quantitySold" } } },
  ]);

  const movementQuery = {};
  if (isManager) {
    movementQuery.$or = [
      { branch: req.user.branch },
      { sourceBranch: req.user.branch },
      { destinationBranch: req.user.branch },
    ];
  } else if (requestedBranchId !== "all") {
    movementQuery.$or = [
      { branch: requestedBranchId },
      { sourceBranch: requestedBranchId },
      { destinationBranch: requestedBranchId },
    ];
  }

  const movements = await StockMovement.find(movementQuery)
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("product", "productName")
    .populate("branch", "branchName")
    .populate("sourceBranch", "branchName")
    .populate("destinationBranch", "branchName");

  const stats = {
    totalInventoryUnits: inventoryRows.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    activeBranches: inventoryIds.size,
    liveSalesToday: salesToday[0]?.total || 0,
    lowStockAlerts: inventoryRows.filter((row) => Number(row.quantity || 0) < 10).length,
  };

  res.status(200).json({
    stats,
    inventory: inventoryRows,
    movements: movements.map((entry) => ({
      id: entry._id,
      type: entry.type,
      message: entry.message,
      quantity: entry.quantity,
      createdAt: entry.createdAt,
    })),
    timestamp: new Date().toISOString(),
  });
};

module.exports = { getLiveInventory };
