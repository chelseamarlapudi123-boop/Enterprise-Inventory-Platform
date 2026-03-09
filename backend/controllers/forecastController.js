const Branch = require("../models/Branch");
const { calculateRuleBasedForecast } = require("../services/forecastService");

const getBranchForecast = async (req, res) => {
  const { branchId } = req.params;

  if (req.user.role === "manager" && String(req.user.branch) !== String(branchId)) {
    return res.status(403).json({ message: "Forbidden: manager can only access own branch forecast" });
  }

  const branch = await Branch.findById(branchId);
  if (!branch) {
    return res.status(404).json({ message: "Branch not found" });
  }

  const forecast = await calculateRuleBasedForecast({ branchId, lookbackDays: 30 });
  return res.status(200).json({
    branch,
    formula: {
      averageDailySales: "totalSalesLast30Days / 30",
      daysRemaining: "currentStock / averageDailySales",
      alertCondition: "daysRemaining < 7",
    },
    forecast,
  });
};

module.exports = {
  getBranchForecast,
};
