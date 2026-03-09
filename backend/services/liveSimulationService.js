const Inventory = require("../models/Inventory");
const Sale = require("../models/Sale");
const Product = require("../models/Product");
const Branch = require("../models/Branch");
const { logStockMovement } = require("./stockMovementService");

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const pickRandom = (arr) => arr[randomInt(0, arr.length - 1)];

let simulationInterval = null;

const simulateSale = async () => {
  const candidates = await Inventory.find({ quantity: { $gte: 2 } })
    .populate("product", "productName")
    .populate("branch", "branchName")
    .limit(300);

  if (!candidates.length) return;

  const target = pickRandom(candidates);
  const qty = randomInt(1, Math.min(6, target.quantity));
  target.quantity -= qty;
  target.lastUpdated = new Date();
  await target.save();

  await Sale.create({
    product: target.product._id,
    branch: target.branch._id,
    quantitySold: qty,
    date: new Date(),
  });

  await logStockMovement({
    type: "sale",
    product: target.product._id,
    branch: target.branch._id,
    quantity: qty,
    message: `- ${qty} ${target.product.productName} sold in ${target.branch.branchName}`,
  });
};

const simulateAddStock = async () => {
  const items = await Inventory.find()
    .populate("product", "productName")
    .populate("branch", "branchName")
    .limit(300);
  if (!items.length) return;

  const target = pickRandom(items);
  const qty = randomInt(5, 25);
  target.quantity += qty;
  target.lastUpdated = new Date();
  await target.save();

  await logStockMovement({
    type: "add",
    product: target.product._id,
    branch: target.branch._id,
    quantity: qty,
    message: `+ ${qty} ${target.product.productName} added to ${target.branch.branchName}`,
  });
};

const simulateTransfer = async () => {
  const sourceCandidates = await Inventory.find({ quantity: { $gte: 8 } })
    .populate("product", "productName")
    .populate("branch", "branchName")
    .limit(300);
  if (!sourceCandidates.length) return;

  const source = pickRandom(sourceCandidates);
  const destination = await Inventory.findOne({
    product: source.product._id,
    branch: { $ne: source.branch._id },
  })
    .populate("branch", "branchName")
    .populate("product", "productName");

  if (!destination) return;

  const qty = randomInt(3, Math.min(12, source.quantity));

  source.quantity -= qty;
  source.lastUpdated = new Date();
  await source.save();

  destination.quantity += qty;
  destination.lastUpdated = new Date();
  await destination.save();

  await logStockMovement({
    type: "transfer",
    product: source.product._id,
    sourceBranch: source.branch._id,
    destinationBranch: destination.branch._id,
    quantity: qty,
    message: `→ ${qty} ${source.product.productName} transferred ${source.branch.branchName} → ${destination.branch.branchName}`,
  });
};

const ensureMinimumDemoInventory = async () => {
  const [branches, products] = await Promise.all([Branch.find(), Product.find()]);
  if (!branches.length || !products.length) return;

  const count = await Inventory.countDocuments();
  if (count > 0) return;

  const docs = [];
  for (const branch of branches) {
    for (const product of products) {
      docs.push({
        branch: branch._id,
        product: product._id,
        quantity: randomInt(30, 500),
        lastUpdated: new Date(),
      });
    }
  }
  await Inventory.insertMany(docs);
};

const runOneSimulationTick = async () => {
  const events = [simulateSale, simulateAddStock, simulateTransfer];
  const run = pickRandom(events);
  await run();
};

const startLiveSimulation = async () => {
  if (simulationInterval) return;
  await ensureMinimumDemoInventory();

  simulationInterval = setInterval(() => {
    runOneSimulationTick().catch((err) => {
      console.error(`Live simulation tick failed: ${err.message}`);
    });
  }, 3000);
};

module.exports = { startLiveSimulation };
