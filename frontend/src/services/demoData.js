export const demoBranches = [
  { _id: "b-hyd", branchName: "Hyderabad", location: "Hyderabad", manager: { name: "Rajesh Kumar" }, contactNumber: "+91 98765 11111" },
  { _id: "b-mum", branchName: "Mumbai", location: "Mumbai", manager: { name: "Ananya Sharma" }, contactNumber: "+91 98765 22222" },
  { _id: "b-del", branchName: "Delhi", location: "Delhi", manager: { name: "Vikram Singh" }, contactNumber: "+91 98765 33333" },
  { _id: "b-blr", branchName: "Bangalore", location: "Bangalore", manager: { name: "Priya Nair" }, contactNumber: "+91 98765 44444" },
  { _id: "b-che", branchName: "Chennai", location: "Chennai", manager: { name: "Arjun Menon" }, contactNumber: "+91 98765 55555" },
  { _id: "b-pun", branchName: "Pune", location: "Pune", manager: { name: "Sneha Patil" }, contactNumber: "+91 98765 66666" },
];

export const demoProducts = [
  { _id: "p1", productId: "PRD-1001", productName: "Laptop", category: "Electronics", price: 1200, supplier: "Dell" },
  { _id: "p2", productId: "PRD-1002", productName: "Monitor", category: "Electronics", price: 280, supplier: "HP" },
  { _id: "p3", productId: "PRD-1003", productName: "Keyboard", category: "Accessories", price: 45, supplier: "Logitech" },
  { _id: "p4", productId: "PRD-1004", productName: "Mouse", category: "Accessories", price: 25, supplier: "Logitech" },
  { _id: "p5", productId: "PRD-1005", productName: "Office Chair", category: "Office Equipment", price: 190, supplier: "Samsung" },
  { _id: "p6", productId: "PRD-1006", productName: "Printer", category: "Office Equipment", price: 340, supplier: "Canon" },
  { _id: "p7", productId: "PRD-1007", productName: "Router", category: "Electronics", price: 150, supplier: "HP" },
  { _id: "p8", productId: "PRD-1008", productName: "UPS", category: "Electronics", price: 220, supplier: "Dell" },
  { _id: "p9", productId: "PRD-1009", productName: "Desk Lamp", category: "Accessories", price: 30, supplier: "Samsung" },
  { _id: "p10", productId: "PRD-1010", productName: "External Hard Drive", category: "Electronics", price: 110, supplier: "Dell" },
];

export const demoSales = [
  { _id: "s1", date: "2026-03-05", branch: { branchName: "Hyderabad" }, product: { productName: "Laptop", price: 1200 }, quantitySold: 3, salesValue: 3600 },
  { _id: "s2", date: "2026-03-05", branch: { branchName: "Mumbai" }, product: { productName: "Monitor", price: 280 }, quantitySold: 5, salesValue: 1400 },
  { _id: "s3", date: "2026-03-04", branch: { branchName: "Delhi" }, product: { productName: "Office Chair", price: 190 }, quantitySold: 2, salesValue: 380 },
  { _id: "s4", date: "2026-03-04", branch: { branchName: "Bangalore" }, product: { productName: "Printer", price: 340 }, quantitySold: 1, salesValue: 340 },
  { _id: "s5", date: "2026-03-03", branch: { branchName: "Chennai" }, product: { productName: "Keyboard", price: 45 }, quantitySold: 6, salesValue: 270 },
];

export const demoLowStockAlerts = [
  { id: "a1", productName: "Laptop", branchName: "Delhi", quantity: 5 },
  { id: "a2", productName: "Printer Ink", branchName: "Hyderabad", quantity: 3 },
  { id: "a3", productName: "Office Chairs", branchName: "Mumbai", quantity: 7 },
];
