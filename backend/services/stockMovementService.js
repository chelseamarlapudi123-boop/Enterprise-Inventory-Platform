const StockMovement = require("../models/StockMovement");

const logStockMovement = async ({
  type,
  product,
  branch = null,
  sourceBranch = null,
  destinationBranch = null,
  quantity,
  message,
}) => {
  await StockMovement.create({
    type,
    product,
    branch,
    sourceBranch,
    destinationBranch,
    quantity,
    message,
  });
};

module.exports = { logStockMovement };
