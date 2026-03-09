const Sale = require("../models/Sale");
const Inventory = require("../models/Inventory");

const calculateRuleBasedForecast = async ({ branchId, lookbackDays = 30 }) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - lookbackDays);

  const salesSummary = await Sale.aggregate([
    {
      $match: {
        branch: branchId,
        date: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: "$product",
        totalSalesLast30Days: { $sum: "$quantitySold" },
      },
    },
  ]);

  const inventoryByProduct = await Inventory.find({ branch: branchId }).lean();
  const inventoryMap = new Map(inventoryByProduct.map((item) => [String(item.product), item]));
  const salesMap = new Map(salesSummary.map((item) => [String(item._id), item.totalSalesLast30Days]));

  const results = [];
  for (const stockItem of inventoryByProduct) {
    const productId = String(stockItem.product);
    const totalSalesLast30Days = salesMap.get(productId) || 0;
    const averageDailySales = totalSalesLast30Days / lookbackDays;
    const currentStock = stockItem.quantity || 0;
    const daysRemaining = averageDailySales > 0 ? currentStock / averageDailySales : null;
    const alert =
      daysRemaining !== null && daysRemaining < 7
        ? "⚠ Product stock will run out soon."
        : null;

    results.push({
      branch: stockItem.branch,
      product: stockItem.product,
      totalSalesLast30Days,
      averageDailySales,
      currentStock,
      daysRemaining,
      alert,
    });
  }

  return results;
};

module.exports = { calculateRuleBasedForecast };
