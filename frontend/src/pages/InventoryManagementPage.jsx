import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const PIE_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];
const PAGE_SIZE = 6;

const SAMPLE_INVENTORY = [
  { id: "s1", productName: "Laptop", category: "Electronics", branchName: "Hyderabad", quantity: 32, lastUpdated: "2026-03-05T10:00:00.000Z" },
  { id: "s2", productName: "Monitor", category: "Electronics", branchName: "Mumbai", quantity: 18, lastUpdated: "2026-03-05T12:00:00.000Z" },
  { id: "s3", productName: "Office Chair", category: "Furniture", branchName: "Delhi", quantity: 9, lastUpdated: "2026-03-04T09:30:00.000Z" },
  { id: "s4", productName: "Printer", category: "Accessories", branchName: "Bangalore", quantity: 4, lastUpdated: "2026-03-04T14:00:00.000Z" },
  { id: "s5", productName: "Keyboard", category: "Stationery", branchName: "Hyderabad", quantity: 27, lastUpdated: "2026-03-03T16:20:00.000Z" },
  { id: "s6", productName: "Mouse", category: "Accessories", branchName: "Mumbai", quantity: 11, lastUpdated: "2026-03-03T08:10:00.000Z" },
  { id: "s7", productName: "Projector", category: "Electronics", branchName: "Delhi", quantity: 6, lastUpdated: "2026-03-02T11:45:00.000Z" },
  { id: "s8", productName: "Desk Lamp", category: "Furniture", branchName: "Bangalore", quantity: 15, lastUpdated: "2026-03-01T13:50:00.000Z" },
];

const SAMPLE_ACTIVITY = [
  { id: "a1", type: "added", message: "+ 50 Laptops added to Hyderabad", time: "2h ago" },
  { id: "a2", type: "sold", message: "- 10 Monitors sold in Mumbai", time: "4h ago" },
  { id: "a3", type: "transfer", message: "-> 20 Chairs transferred from Delhi to Bangalore", time: "7h ago" },
  { id: "a4", type: "updated", message: "Stock updated for Printer in Bangalore", time: "1d ago" },
];

const ProductsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 7 12 3l9 4-9 4-9-4Z" stroke="currentColor" strokeWidth="1.7" />
    <path d="M3 7v10l9 4 9-4V7" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

const WarehouseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 10 12 4l9 6v10H3V10Z" stroke="currentColor" strokeWidth="1.7" />
    <path d="M8 20v-6h8v6" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

const AlertIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 3 2 20h20L12 3Z" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 9v5" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="12" cy="17" r="1" fill="currentColor" />
  </svg>
);

const BranchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="4" width="7" height="16" stroke="currentColor" strokeWidth="1.7" />
    <rect x="14" y="8" width="7" height="12" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

const getStatus = (quantity) => {
  if (quantity === 0) {
    return { label: "Out of Stock", className: "border border-red-200 bg-red-100 text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-300" };
  }
  if (quantity > 0 && quantity < 50) {
    return { label: "Critical Level", className: "border border-orange-200 bg-orange-100 text-orange-700 dark:border-orange-800 dark:bg-orange-900/40 dark:text-orange-300" };
  }
  if (quantity >= 50 && quantity < 200) {
    return { label: "Low Stock", className: "border border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-300" };
  }
  if (quantity >= 200 && quantity <= 1000) {
    return { label: "Optimal", className: "border border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" };
  }
  return { label: "Overstocked", className: "border border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-300" };
};

const formatNumber = (num) => new Intl.NumberFormat().format(num || 0);

const InventoryManagementPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const isAdmin = user?.role === "admin";

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [activity, setActivity] = useState(SAMPLE_ACTIVITY);

  const [addForm, setAddForm] = useState({ branch: "", product: "", quantity: "" });
  const [updateForm, setUpdateForm] = useState({ branch: "", product: "", quantity: "" });
  const [transferForm, setTransferForm] = useState({ product: "", sourceBranch: "", destinationBranch: "", quantity: "" });

  const addActivity = (message, type = "updated") => {
    const item = {
      id: String(Date.now()),
      type,
      message,
      time: "just now",
    };

    const next = [item, ...activity].slice(0, 8);
    setActivity(next);
    localStorage.setItem("inventoryActivity", JSON.stringify(next));
  };

  const normalizeInventoryRows = (inputRows) =>
    inputRows.map((item, index) => ({
      id: item._id || item.id || `row-${index}`,
      productId: item.product?._id || item.product || "",
      branchId: item.branch?._id || item.branch || "",
      productName: item.product?.productName || item.productName || "Unknown Product",
      category: item.product?.category || item.category || "General",
      branchName: item.branch?.branchName || item.branchName || "Unknown Branch",
      quantity: Number(item.quantity || 0),
      lastUpdated: item.lastUpdated || item.updatedAt || item.createdAt || new Date().toISOString(),
    }));

  const fetchAllInventory = async (branchList) => {
    if (!branchList.length) return [];

    const responses = await Promise.all(
      branchList.map((branch) => api.get(`/api/inventory/branch/${branch._id}`).catch(() => ({ data: [] })))
    );

    return responses.flatMap((res) => res.data || []);
  };

  const loadDashboardData = async () => {
    setLoading(true);

    try {
      const storedActivity = JSON.parse(localStorage.getItem("inventoryActivity") || "null");
      if (storedActivity?.length) {
        setActivity(storedActivity);
      }

      if (isAdmin) {
        const [branchRes, productRes] = await Promise.all([
          api.get("/api/branches").catch(() => ({ data: [] })),
          api.get("/api/products").catch(() => ({ data: [] })),
        ]);

        const branchList = branchRes.data || [];
        const productList = productRes.data || [];

        setBranches(branchList);
        setProducts(productList);

        if (!addForm.branch && branchList[0]?._id) {
          setAddForm((prev) => ({ ...prev, branch: branchList[0]._id }));
          setUpdateForm((prev) => ({ ...prev, branch: branchList[0]._id }));
          setTransferForm((prev) => ({ ...prev, sourceBranch: branchList[0]._id }));
        }

        let inventoryRows = normalizeInventoryRows(await fetchAllInventory(branchList));
        if (!inventoryRows.length) {
          inventoryRows = normalizeInventoryRows(SAMPLE_INVENTORY);
        }

        setRows(inventoryRows);
      } else {
        const inventoryRes = await api.get(`/api/inventory/branch/${user?.branch}`).catch(() => ({ data: [] }));
        let inventoryRows = normalizeInventoryRows(inventoryRes.data || []);

        if (!inventoryRows.length) {
          inventoryRows = normalizeInventoryRows(SAMPLE_INVENTORY.filter((item) => item.branchName === "Hyderabad"));
        }

        setRows(inventoryRows);
        setProducts(inventoryRows.map((item) => ({ _id: item.productId, productName: item.productName })));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, user?.branch]);

  const branchOptions = useMemo(() => {
    const names = [...new Set(rows.map((row) => row.branchName))];
    return names.sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const categoryOptions = useMemo(() => {
    const names = [...new Set(rows.map((row) => row.category))];
    return names.sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = `${row.productName} ${row.category} ${row.branchName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase().trim());
      const matchesBranch = branchFilter === "all" || row.branchName === branchFilter;
      const matchesCategory = categoryFilter === "all" || row.category === categoryFilter;
      return matchesSearch && matchesBranch && matchesCategory;
    });
  }, [rows, searchTerm, branchFilter, categoryFilter]);

  const summary = useMemo(() => {
    const totalProducts = new Set(filteredRows.map((row) => row.productName)).size;
    const totalQuantity = filteredRows.reduce((sum, row) => sum + row.quantity, 0);
    const lowStock = filteredRows.filter((row) => row.quantity < 10).length;
    const branchesActive = new Set(filteredRows.map((row) => row.branchName)).size;

    return { totalProducts, totalQuantity, lowStock, branchesActive };
  }, [filteredRows]);

  const categoryPieData = useMemo(() => {
    const map = new Map();
    filteredRows.forEach((row) => {
      map.set(row.category, (map.get(row.category) || 0) + row.quantity);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredRows]);

  const branchBarData = useMemo(() => {
    const map = new Map();
    filteredRows.forEach((row) => {
      map.set(row.branchName, (map.get(row.branchName) || 0) + row.quantity);
    });
    return Array.from(map.entries()).map(([branch, quantity]) => ({ branch, quantity }));
  }, [filteredRows]);

  const alerts = useMemo(
    () =>
      filteredRows
        .filter((row) => row.quantity < 10)
        .sort((a, b) => a.quantity - b.quantity)
        .slice(0, 6)
        .map((row) => ({
          id: row.id,
          message: `${row.productName} stock in ${row.branchName} is low (${row.quantity} remaining)`,
          critical: true,
        })),
    [filteredRows]
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, page]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, branchFilter, categoryFilter]);

  const addStock = async (e) => {
    e.preventDefault();
    await api.post("/api/inventory/add", {
      branch: addForm.branch,
      product: addForm.product,
      quantity: Number(addForm.quantity),
    });
    addActivity(`+ ${addForm.quantity} units added to selected branch`, "added");
    await loadDashboardData();
    setAddForm((prev) => ({ ...prev, quantity: "", product: "" }));
  };

  const updateStock = async (e) => {
    e.preventDefault();
    await api.put("/api/inventory/update", {
      branch: updateForm.branch,
      product: updateForm.product,
      quantity: Number(updateForm.quantity),
    });
    addActivity(`Stock updated to ${updateForm.quantity} units`, "updated");
    await loadDashboardData();
    setUpdateForm((prev) => ({ ...prev, quantity: "", product: "" }));
  };

  const transferStock = async (e) => {
    e.preventDefault();
    await api.post("/api/inventory/transfer", {
      product: transferForm.product,
      sourceBranch: transferForm.sourceBranch,
      destinationBranch: transferForm.destinationBranch,
      quantity: Number(transferForm.quantity),
    });
    addActivity(
      `-> ${transferForm.quantity} units transferred between branches`,
      "transfer"
    );
    await loadDashboardData();
    setTransferForm((prev) => ({ ...prev, quantity: "", product: "" }));
  };

  const summaryCards = [
    {
      title: "Total Products",
      value: formatNumber(summary.totalProducts),
      subtitle: "Tracked SKUs",
      icon: <ProductsIcon />,
      bg: "from-sky-500/15 to-sky-100",
      iconColor: "text-sky-600",
    },
    {
      title: "Inventory Quantity",
      value: `${formatNumber(summary.totalQuantity)} units`,
      subtitle: "Current stock volume",
      icon: <WarehouseIcon />,
      bg: "from-emerald-500/15 to-emerald-100",
      iconColor: "text-emerald-600",
    },
    {
      title: "Low Stock Alerts",
      value: formatNumber(summary.lowStock),
      subtitle: "Needs replenishment",
      icon: <AlertIcon />,
      bg: "from-amber-500/15 to-amber-100",
      iconColor: "text-amber-600",
    },
    {
      title: "Branches Active",
      value: formatNumber(summary.branchesActive),
      subtitle: "With inventory",
      icon: <BranchIcon />,
      bg: "from-violet-500/15 to-violet-100",
      iconColor: "text-violet-600",
    },
  ];

  const chartPalette = isDark
    ? {
        pie: ["#60a5fa", "#34d399", "#fbbf24", "#a78bfa"],
        bar: "#60a5fa",
        grid: "rgba(148,163,184,0.35)",
      }
    : {
        pie: PIE_COLORS,
        bar: "#0ea5e9",
        grid: "#e2e8f0",
      };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-gray-100">Inventory Intelligence Dashboard</h2>
            <p className="text-sm text-slate-500 dark:text-gray-400">Real-time inventory visibility across branches and categories.</p>
          </div>
          <button
            onClick={() => navigate("/live-inventory")}
            className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white shadow hover:bg-red-600"
          >
            {loading ? "LIVE VIEW" : "LIVE VIEW"}
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <article
            key={card.title}
            className={`rounded-xl border border-slate-200 bg-gradient-to-br ${card.bg} p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-800 dark:shadow-lg`}
          >
            <div className={`inline-flex rounded-lg bg-white p-2 ${card.iconColor} dark:bg-gray-700`}>{card.icon}</div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">{card.title}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-gray-100">{card.value}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">{card.subtitle}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Inventory Distribution by Category</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryPieData} dataKey="value" nameKey="name" outerRadius={90} innerRadius={45}>
                  {categoryPieData.map((entry, index) => (
                    <Cell key={entry.name} fill={chartPalette.pie[index % chartPalette.pie.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-5">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Inventory Levels by Branch</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchBarData}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="quantity" radius={[8, 8, 0, 0]} fill={chartPalette.bar} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Low Stock Alerts</h3>
          <div className="mt-3 space-y-3">
            {alerts.length ? (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    alert.critical
                      ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      : "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {alert.critical ? "?" : "!"} {alert.message}
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                No low stock alerts for current filters.
              </p>
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Inventory Table</h3>
            <div className="grid w-full gap-2 md:w-auto md:grid-cols-3">
              <input
                type="text"
                placeholder="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                disabled={!isAdmin}
              >
                <option value="all">All Branches</option>
                {branchOptions.map((branchName) => (
                  <option key={branchName} value={branchName}>
                    {branchName}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm dark:bg-gray-800">
                <thead className="bg-slate-900 text-slate-100 dark:border-gray-700 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.length ? (
                    paginatedRows.map((row) => {
                      const status = getStatus(row.quantity);
                      return (
                        <tr className="border-t border-slate-100 transition hover:bg-slate-50 dark:border-gray-700 dark:hover:bg-gray-700" key={row.id}>
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-gray-100">{row.productName}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-gray-300">{row.category}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-gray-300">{row.branchName}</td>
                          <td className="px-4 py-3 text-slate-800 dark:text-gray-100">{formatNumber(row.quantity)}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${status.className}`}>
                              {status.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-gray-400">
                            {new Date(row.lastUpdated).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-4 py-5 text-center text-slate-500 dark:text-gray-400" colSpan={6}>
                        {loading ? "Loading inventory..." : "No inventory records found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-gray-400">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Recent Stock Activity</h3>
          <ul className="mt-4 space-y-3">
            {activity.map((item) => (
              <li className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-900" key={item.id}>
                <p className="text-sm text-slate-800 dark:text-gray-100">{item.message}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">{item.time}</p>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {isAdmin ? (
        <section className="grid gap-4 xl:grid-cols-3">
          <form className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg" onSubmit={addStock}>
            <h4 className="font-semibold text-slate-900 dark:text-gray-100">Stock added</h4>
            <div className="mt-3 space-y-2">
              <select value={addForm.branch} onChange={(e) => setAddForm((p) => ({ ...p, branch: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                <option value="">Select Branch</option>
                {branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                ))}
              </select>
              <select value={addForm.product} onChange={(e) => setAddForm((p) => ({ ...p, product: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required>
                <option value="">Select Product</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>{product.productName}</option>
                ))}
              </select>
              <input type="number" min="1" value={addForm.quantity} onChange={(e) => setAddForm((p) => ({ ...p, quantity: e.target.value }))} placeholder="Quantity" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required />
              <button className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Add Stock</button>
            </div>
          </form>

          <form className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg" onSubmit={updateStock}>
            <h4 className="font-semibold text-slate-900 dark:text-gray-100">Stock updated</h4>
            <div className="mt-3 space-y-2">
              <select value={updateForm.branch} onChange={(e) => setUpdateForm((p) => ({ ...p, branch: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
                <option value="">Select Branch</option>
                {branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                ))}
              </select>
              <select value={updateForm.product} onChange={(e) => setUpdateForm((p) => ({ ...p, product: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required>
                <option value="">Select Product</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>{product.productName}</option>
                ))}
              </select>
              <input type="number" min="0" value={updateForm.quantity} onChange={(e) => setUpdateForm((p) => ({ ...p, quantity: e.target.value }))} placeholder="New quantity" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required />
              <button className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white">Update Stock</button>
            </div>
          </form>

          <form className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg" onSubmit={transferStock}>
            <h4 className="font-semibold text-slate-900 dark:text-gray-100">Stock transferred</h4>
            <div className="mt-3 space-y-2">
              <select value={transferForm.product} onChange={(e) => setTransferForm((p) => ({ ...p, product: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required>
                <option value="">Select Product</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>{product.productName}</option>
                ))}
              </select>
              <select value={transferForm.sourceBranch} onChange={(e) => setTransferForm((p) => ({ ...p, sourceBranch: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required>
                <option value="">Source Branch</option>
                {branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                ))}
              </select>
              <select value={transferForm.destinationBranch} onChange={(e) => setTransferForm((p) => ({ ...p, destinationBranch: e.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required>
                <option value="">Destination Branch</option>
                {branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                ))}
              </select>
              <input type="number" min="1" value={transferForm.quantity} onChange={(e) => setTransferForm((p) => ({ ...p, quantity: e.target.value }))} placeholder="Quantity" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" required />
              <button className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">Transfer Stock</button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
};

export default InventoryManagementPage;
