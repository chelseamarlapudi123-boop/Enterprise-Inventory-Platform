const Branch = require("../models/Branch");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Sale = require("../models/Sale");
const User = require("../models/User");

const BRANCHES = [
  { branchName: "Hyderabad", location: "Hyderabad", managerName: "Rajesh Kumar", contactNumber: "+91 98765 11111" },
  { branchName: "Mumbai", location: "Mumbai", managerName: "Ananya Sharma", contactNumber: "+91 98765 22222" },
  { branchName: "Delhi", location: "Delhi", managerName: "Vikram Singh", contactNumber: "+91 98765 33333" },
  { branchName: "Bangalore", location: "Bangalore", managerName: "Priya Nair", contactNumber: "+91 98765 44444" },
  { branchName: "Chennai", location: "Chennai", managerName: "Arjun Menon", contactNumber: "+91 98765 55555" },
  { branchName: "Pune", location: "Pune", managerName: "Sneha Patil", contactNumber: "+91 98765 66666" },
];

const PRODUCTS = [
  { productId: "PRD-1001", productName: "Laptop", category: "Electronics", price: 1200, supplier: "Dell" },
  { productId: "PRD-1002", productName: "Monitor", category: "Electronics", price: 280, supplier: "HP" },
  { productId: "PRD-1003", productName: "Keyboard", category: "Accessories", price: 45, supplier: "Logitech" },
  { productId: "PRD-1004", productName: "Mouse", category: "Accessories", price: 25, supplier: "Logitech" },
  { productId: "PRD-1005", productName: "Office Chair", category: "Office Equipment", price: 190, supplier: "Samsung" },
  { productId: "PRD-1006", productName: "Printer", category: "Office Equipment", price: 340, supplier: "Canon" },
  { productId: "PRD-1007", productName: "Router", category: "Electronics", price: 150, supplier: "HP" },
  { productId: "PRD-1008", productName: "UPS", category: "Electronics", price: 220, supplier: "Dell" },
  { productId: "PRD-1009", productName: "Desk Lamp", category: "Accessories", price: 30, supplier: "Samsung" },
  {
    productId: "PRD-1010",
    productName: "External Hard Drive",
    category: "Electronics",
    price: 110,
    supplier: "Dell",
  },
];

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const seedDemoData = async () => {
  const [branchCount, productCount, inventoryCount, saleCount] = await Promise.all([
    Branch.countDocuments(),
    Product.countDocuments(),
    Inventory.countDocuments(),
    Sale.countDocuments(),
  ]);

  if (branchCount > 0 && productCount > 0 && inventoryCount > 0 && saleCount > 0) {
    return;
  }

  let admin = await User.findOne({ role: "admin" });
  if (!admin) {
    admin = await User.create({
      name: "System Admin",
      email: "admin@enterprise.local",
      password: "Admin@123",
      role: "admin",
    });
  }

  let seededBranches = await Branch.find();
  if (!seededBranches.length) {
    seededBranches = [];
    for (let i = 0; i < BRANCHES.length; i += 1) {
      const branchSeed = BRANCHES[i];
      const managerEmail = `${branchSeed.branchName.toLowerCase()}@enterprise.local`;

      let manager = await User.findOne({ email: managerEmail });
      if (!manager) {
        manager = await User.create({
          name: branchSeed.managerName,
          email: managerEmail,
          password: "Manager@123",
          role: "manager",
        });
      }

      const branch = await Branch.create({
        branchName: branchSeed.branchName,
        location: branchSeed.location,
        manager: manager._id,
        contactNumber: branchSeed.contactNumber,
      });

      manager.branch = branch._id;
      await manager.save();

      seededBranches.push(branch);
    }
  }

  let seededProducts = await Product.find();
  if (!seededProducts.length) {
    seededProducts = await Product.insertMany(PRODUCTS);
  }

  const existingInventoryCount = await Inventory.countDocuments();
  if (!existingInventoryCount) {
    const inventoryRows = [];
    for (const branch of seededBranches) {
      for (const product of seededProducts) {
        inventoryRows.push({
          branch: branch._id,
          product: product._id,
          quantity: randomInt(20, 500),
          lastUpdated: new Date(),
        });
      }
    }
    await Inventory.insertMany(inventoryRows);
  }

  const existingSalesCount = await Sale.countDocuments();
  if (!existingSalesCount) {
    const salesRows = [];
    const now = new Date();
    for (let day = 0; day < 35; day += 1) {
      const dayDate = new Date(now);
      dayDate.setDate(now.getDate() - day);

      const txCount = day < 30 ? randomInt(4, 10) : randomInt(1, 3);
      for (let i = 0; i < txCount; i += 1) {
        const branch = seededBranches[randomInt(0, seededBranches.length - 1)];
        const product = seededProducts[randomInt(0, seededProducts.length - 1)];
        const quantitySold = randomInt(1, 8);

        salesRows.push({
          branch: branch._id,
          product: product._id,
          quantitySold,
          date: new Date(dayDate.getTime() - randomInt(0, 20) * 60 * 60 * 1000),
        });
      }
    }
    await Sale.insertMany(salesRows);
  }

  console.log("Demo seed data loaded.");
};

module.exports = seedDemoData;
