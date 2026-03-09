import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../services/api";
import DataTable from "../components/DataTable";
import { demoBranches, demoLowStockAlerts, demoProducts, demoSales } from "../services/demoData";
import { useTheme } from "../hooks/useTheme";

const PIE_COLORS = ["#0284c7", "#10b981", "#f59e0b"];

const buildDemoInventory = () => {
  const rows = [];
  demoBranches.forEach((branch, branchIndex) => {
    demoProducts.forEach((product, productIndex) => {
      const base = 20 + ((branchIndex + 1) * (productIndex + 3) * 7) % 480;
      rows.push({
        id: `${branch._id}-${product._id}`,
        branchName: branch.branchName,
        category: product.category,
        productName: product.productName,
        quantity: base,
      });
    });
  });
  return rows;
};

const CardIcon = ({ type }) => {
  const icons = {
    products: <path d="M3 7 12 3l9 4-9 4-9-4Zm0 0v10l9 4 9-4V7" />,
    branches: <path d="M4 20V4h6v16H4Zm10 0V8h6v12h-6Z" />,
    inventory: <path d="M3 10 12 4l9 6v10H3V10Zm5 10v-6h8v6" />,
    alert: <path d="M12 3 2 20h20L12 3Zm0 6v5m0 3h.01" />,
    today: <path d="M4 6h16v14H4V6Zm0 4h16" />,
    month: <path d="M6 3v4m12-4v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  };
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      {icons[type]}
    </svg>
  );
};

const AdminDashboardPage = () => {
  const { isDark } = useTheme();
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [inventoryRows, setInventoryRows] = useState([]);
  const [salesRows, setSalesRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [productRes, branchRes, salesRes] = await Promise.all([
          api.get("/api/products").catch(() => ({ data: [] })),
          api.get("/api/branches").catch(() => ({ data: [] })),
          api.get("/api/sales").catch(() => ({ data: [] })),
        ]);

        const apiProducts = productRes.data || [];
        const apiBranches = branchRes.data || [];

        setProducts(apiProducts.length ? apiProducts : demoProducts);
        setBranches(apiBranches.length ? apiBranches : demoBranches);

        let inventory = [];
        if (apiBranches.length) {
          const invResponses = await Promise.all(
            apiBranches.map((branch) => api.get(`/api/inventory/branch/${branch._id}`).catch(() => ({ data: [] })))
          );
          inventory = invResponses.flatMap((res) => res.data || []).map((item) => ({
            id: item._id,
            branchName: item.branch?.branchName || "Unknown",
            category: item.product?.category || "General",
            productName: item.product?.productName || "Unknown",
            quantity: Number(item.quantity || 0),
          }));
        }

        setInventoryRows(inventory.length ? inventory : buildDemoInventory());
        setSalesRows((salesRes.data || []).length ? salesRes.data : demoSales);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const summary = useMemo(() => {
    const today = new Date();
    const month = today.getMonth();
    const year = today.getFullYear();

    const todaySales = salesRows.reduce((sum, sale) => {
      const saleDate = new Date(sale.date);
      return saleDate.toDateString() === today.toDateString() ? sum + Number(sale.quantitySold || 0) : sum;
    }, 0);

    const monthlySales = salesRows.reduce((sum, sale) => {
      const saleDate = new Date(sale.date);
      return saleDate.getMonth() === month && saleDate.getFullYear() === year
        ? sum + Number(sale.quantitySold || 0)
        : sum;
    }, 0);

    const totalInventoryUnits = inventoryRows.reduce((sum, row) => sum + row.quantity, 0);
    const lowStockAlerts = inventoryRows.filter((row) => row.quantity < 10).length;

    return {
      totalProducts: products.length,
      totalBranches: branches.length,
      totalInventoryUnits,
      lowStockAlerts,
      todaySales,
      monthlySales,
    };
  }, [salesRows, inventoryRows, products, branches]);

  const pieData = useMemo(() => {
    const bucket = { Electronics: 0, "Office Equipment": 0, Accessories: 0 };
    inventoryRows.forEach((row) => {
      bucket[row.category] = (bucket[row.category] || 0) + row.quantity;
    });
    return Object.entries(bucket).map(([name, value]) => ({ name, value }));
  }, [inventoryRows]);

  const barData = useMemo(() => {
    const bucket = {};
    inventoryRows.forEach((row) => {
      bucket[row.branchName] = (bucket[row.branchName] || 0) + row.quantity;
    });
    return Object.entries(bucket).map(([branch, quantity]) => ({ branch, quantity }));
  }, [inventoryRows]);

  const lineData = useMemo(() => {
    const today = new Date();
    const dayKeys = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dayKeys.push(d);
    }

    return dayKeys.map((d) => {
      const key = d.toISOString().slice(0, 10);
      const value = salesRows.reduce((sum, sale) => {
        const saleKey = new Date(sale.date).toISOString().slice(0, 10);
        return saleKey === key ? sum + Number(sale.quantitySold || 0) : sum;
      }, 0);
      return { day: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }), sales: value };
    });
  }, [salesRows]);

  const recentSales = useMemo(
    () =>
      [...salesRows]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 8)
        .map((sale) => ({
          date: new Date(sale.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
          branch: sale.branch?.branchName || "Unknown",
          product: sale.product?.productName || "Unknown",
          qty: sale.quantitySold,
        })),
    [salesRows]
  );

  const lowStockItems = useMemo(() => {
    const fromInventory = inventoryRows
      .filter((row) => row.quantity < 10)
      .slice(0, 6)
      .map((row) => ({
        id: row.id,
        text: `${row.productName} - ${row.branchName} - ${row.quantity} remaining`,
      }));

    return fromInventory.length
      ? fromInventory
      : demoLowStockAlerts.map((alert) => ({
          id: alert.id,
          text: `${alert.productName} - ${alert.branchName} - ${alert.quantity} remaining`,
        }));
  }, [inventoryRows]);

  const cards = [
    { title: "Total Products", value: summary.totalProducts, icon: "products", tone: "from-sky-500 to-cyan-500" },
    { title: "Total Branches", value: summary.totalBranches, icon: "branches", tone: "from-emerald-500 to-teal-500" },
    { title: "Total Inventory Units", value: summary.totalInventoryUnits.toLocaleString(), icon: "inventory", tone: "from-indigo-500 to-blue-500" },
    { title: "Low Stock Alerts", value: summary.lowStockAlerts, icon: "alert", tone: "from-rose-500 to-orange-500" },
    { title: "Today's Sales", value: summary.todaySales, icon: "today", tone: "from-violet-500 to-fuchsia-500" },
    { title: "Monthly Sales", value: summary.monthlySales, icon: "month", tone: "from-amber-500 to-orange-500" },
  ];

  const chartPalette = isDark
    ? {
        pie: ["#60a5fa", "#34d399", "#fbbf24", "#a78bfa"],
        bar: "#60a5fa",
        line: "#34d399",
        grid: "rgba(148,163,184,0.35)",
      }
    : {
        pie: PIE_COLORS,
        bar: "#0ea5e9",
        line: "#10b981",
        grid: "#e2e8f0",
      };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <article key={card.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">{card.title}</p>
                <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-gray-100">{card.value}</p>
              </div>
              <div className={`rounded-xl bg-gradient-to-r ${card.tone} p-3 text-white`}>
                <CardIcon type={card.icon} />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Inventory Distribution</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} innerRadius={45}>
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={chartPalette.pie[idx % chartPalette.pie.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Stock by Branch</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="branch" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="quantity" fill={chartPalette.bar} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Sales Trend (7 days)</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="sales" stroke={chartPalette.line} strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-8">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Recent Sales</h3>
          <DataTable
            columns={[
              { key: "date", label: "Date" },
              { key: "branch", label: "Branch" },
              { key: "product", label: "Product" },
              { key: "qty", label: "Qty" },
            ]}
            rows={recentSales}
            emptyText={loading ? "Loading sales..." : "No sales records"}
          />
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Low Stock Alerts</h3>
          <div className="space-y-2">
            {lowStockItems.map((item) => (
              <div key={item.id} className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {item.text}
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
};

export default AdminDashboardPage;
