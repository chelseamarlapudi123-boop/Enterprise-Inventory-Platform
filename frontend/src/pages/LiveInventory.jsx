import { useEffect, useMemo, useRef, useState } from "react";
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
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { demoBranches, demoProducts } from "../services/demoData";

const PIE_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6"];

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

const formatTimeAgo = (iso) => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
};

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const buildFallbackRows = ({ isAdmin, managerBranchName }) => {
  const branches = isAdmin
    ? demoBranches.map((b) => b.branchName)
    : [managerBranchName || "Hyderabad"];

  const rows = [];
  branches.forEach((branchName) => {
    demoProducts.forEach((product, idx) => {
      rows.push({
        id: `${branchName}-${product.productId}`,
        product: product.productName,
        branch: branchName,
        category: product.category,
        quantity: randomInt(30, 500),
        lastUpdated: new Date(Date.now() - idx * 60000).toISOString(),
      });
    });
  });
  return rows;
};

const LiveInventory = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const isAdmin = user?.role === "admin";

  const [branchFilter, setBranchFilter] = useState("all");
  const [branchOptions, setBranchOptions] = useState([]);
  const [rows, setRows] = useState([]);
  const [movements, setMovements] = useState([]);
  const [stats, setStats] = useState({ totalInventoryUnits: 0, activeBranches: 0, liveSalesToday: 0, lowStockAlerts: 0 });
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [changedRowIds, setChangedRowIds] = useState([]);
  const [trendPoints, setTrendPoints] = useState([]);

  const prevQtyRef = useRef(new Map());

  useEffect(() => {
    const initBranches = async () => {
      if (!isAdmin) return;
      const { data } = await api.get("/api/branches").catch(() => ({ data: [] }));
      setBranchOptions((data || []).length ? data : demoBranches);
    };
    initBranches();
  }, [isAdmin]);

  const applyRowAnimations = (normalizedRows) => {
    const changedIds = [];
    const nextMap = new Map();

    normalizedRows.forEach((row) => {
      nextMap.set(row.id, row.quantity);
      const prev = prevQtyRef.current.get(row.id);
      if (prev !== undefined && prev !== row.quantity) {
        changedIds.push(row.id);
      }
    });

    prevQtyRef.current = nextMap;
    setChangedRowIds(changedIds);
    if (changedIds.length) {
      setTimeout(() => setChangedRowIds([]), 900);
    }
  };

  const simulateFallbackTick = (currentRows) => {
    if (!currentRows.length) return { rows: currentRows, movements: [] };
    const nextRows = [...currentRows];
    const idx = randomInt(0, nextRows.length - 1);
    const target = { ...nextRows[idx] };
    const eventRoll = randomInt(1, 3);

    let message = "";
    if (eventRoll === 1) {
      const qty = randomInt(1, 6);
      target.quantity = Math.max(0, target.quantity - qty);
      message = `- ${qty} ${target.product} sold in ${target.branch}`;
    } else if (eventRoll === 2) {
      const qty = randomInt(5, 20);
      target.quantity += qty;
      message = `+ ${qty} ${target.product} added to ${target.branch}`;
    } else {
      const destinationOptions = nextRows.filter((r) => r.product === target.product && r.branch !== target.branch);
      if (destinationOptions.length) {
        const destination = destinationOptions[randomInt(0, destinationOptions.length - 1)];
        const qty = randomInt(3, Math.max(3, Math.min(10, target.quantity || 10)));
        target.quantity = Math.max(0, target.quantity - qty);
        const dIndex = nextRows.findIndex((r) => r.id === destination.id);
        nextRows[dIndex] = { ...destination, quantity: destination.quantity + qty, lastUpdated: new Date().toISOString() };
        message = `? ${qty} ${target.product} transferred ${target.branch} ? ${destination.branch}`;
      }
    }

    target.lastUpdated = new Date().toISOString();
    nextRows[idx] = target;

    return {
      rows: nextRows,
      movements: message ? [{ id: String(Date.now()), message, createdAt: new Date().toISOString() }] : [],
    };
  };

  const computeStatsFromRows = (liveRows) => ({
    totalInventoryUnits: liveRows.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    activeBranches: new Set(liveRows.map((row) => row.branch)).size,
    liveSalesToday: randomInt(8, 35),
    lowStockAlerts: liveRows.filter((row) => Number(row.quantity || 0) < 10).length,
  });

  const fetchLiveData = async () => {
    const query = !isAdmin ? `branchId=${user?.branch}` : `branchId=${branchFilter}`;
    const { data } = await api.get(`/api/live/inventory?${query}`).catch(() => ({ data: null }));

    let normalizedRows = [];
    let nextMovements = [];
    let nextStats = null;

    if (data && (data.inventory || []).length) {
      normalizedRows = (data.inventory || []).map((item) => ({
        id: item._id,
        product: item.product?.productName || "Unknown",
        branch: item.branch?.branchName || "Unknown",
        category: item.product?.category || "General",
        quantity: Number(item.quantity || 0),
        lastUpdated: item.lastUpdated,
      }));

      nextMovements = data.movements || [];
      nextStats = data.stats;
      setLastUpdated(data.timestamp || new Date().toISOString());
    } else {
      const managerBranchName = demoBranches.find((b) => b._id === user?.branch)?.branchName;
      const baseRows = rows.length ? rows : buildFallbackRows({ isAdmin, managerBranchName });
      const sim = simulateFallbackTick(baseRows);
      normalizedRows = sim.rows;
      nextMovements = [...sim.movements, ...movements].slice(0, 20);
      nextStats = computeStatsFromRows(normalizedRows);
      setLastUpdated(new Date().toISOString());
    }

    applyRowAnimations(normalizedRows);
    setRows(normalizedRows);
    setMovements(nextMovements);
    setStats(nextStats || stats);

    setTrendPoints((prev) => {
      const point = {
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        total: (nextStats || stats).totalInventoryUnits || 0,
      };
      return [...prev, point].slice(-12);
    });

    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchFilter, isAdmin, user?.branch]);

  const cards = useMemo(
    () => [
      { title: "Total Inventory Units", value: stats.totalInventoryUnits.toLocaleString() },
      { title: "Active Branches", value: stats.activeBranches },
      { title: "Live Sales Today", value: stats.liveSalesToday },
      { title: "Low Stock Alerts", value: stats.lowStockAlerts },
    ],
    [stats]
  );

  const chartPalette = isDark
    ? {
        pie: ["#60a5fa", "#34d399", "#fbbf24", "#a78bfa"],
        bar: "#60a5fa",
        line: "#f87171",
        grid: "rgba(148,163,184,0.35)",
      }
    : {
        pie: PIE_COLORS,
        bar: "#0ea5e9",
        line: "#ef4444",
        grid: "#e2e8f0",
      };

  const pieData = useMemo(() => {
    const bucket = new Map();
    rows.forEach((row) => bucket.set(row.category, (bucket.get(row.category) || 0) + row.quantity));
    return Array.from(bucket.entries()).map(([name, value]) => ({ name, value }));
  }, [rows]);

  const barData = useMemo(() => {
    const bucket = new Map();
    rows.forEach((row) => bucket.set(row.branch, (bucket.get(row.branch) || 0) + row.quantity));
    return Array.from(bucket.entries()).map(([branch, quantity]) => ({ branch, quantity }));
  }, [rows]);

  const productBarData = useMemo(() => {
    const bucket = new Map();
    rows.forEach((row) => bucket.set(row.product, (bucket.get(row.product) || 0) + row.quantity));
    return Array.from(bucket.entries()).map(([product, quantity]) => ({ product, quantity }));
  }, [rows]);

  const stockBarConfig = useMemo(
    () =>
      isAdmin
        ? {
            title: "Stock Levels Across Branches",
            data: barData,
            xKey: "branch",
          }
        : {
            title: "Stock Distribution in Your Branch",
            data: productBarData,
            xKey: "product",
          },
    [isAdmin, barData, productBarData]
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-red-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-gray-100">Real-Time Inventory Monitoring</h2>
            <p className="text-sm text-slate-500 dark:text-gray-400">Live view of stock levels and movements across branches.</p>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin ? (
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="all">All Branches</option>
                {branchOptions.map((branch) => (
                  <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                ))}
              </select>
            ) : null}
            <span className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-red-600">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
              LIVE MODE
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-gray-400">
          LIVE • Monitoring Active {lastUpdated ? `• Last refresh ${new Date(lastUpdated).toLocaleTimeString()}` : ""}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article key={card.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">{card.title}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-gray-100">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Inventory Distribution by Category</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={92} innerRadius={45}>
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
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">{stockBarConfig.title}</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockBarConfig.data}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey={stockBarConfig.xKey} tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="quantity" fill={chartPalette.bar} radius={[8, 8, 0, 0]} animationDuration={500} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Live Inventory Trend</h3>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendPoints}>
                <CartesianGrid stroke={chartPalette.grid} strokeDasharray="3 3" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke={chartPalette.line} strokeWidth={3} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-9">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Live Inventory Table</h3>
          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-900 text-slate-100 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Stock Status</th>
                    <th className="px-4 py-3">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => {
                      const status = getStatus(row.quantity);
                      return (
                        <tr key={row.id} className="border-t border-slate-100 transition-all duration-200 hover:bg-slate-50 dark:border-gray-700 dark:hover:bg-gray-700">
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-gray-100">{row.product}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-gray-300">{row.branch}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-gray-300">{row.category}</td>
                          <td className={`px-4 py-3 font-semibold text-slate-900 transition ${changedRowIds.includes(row.id) ? "animate-pulse bg-red-50 dark:bg-red-950/60" : "dark:text-gray-100"}`}>
                            {row.quantity}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-gray-400">{new Date(row.lastUpdated).toLocaleString()}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-4 py-5 text-center text-slate-500 dark:text-gray-400" colSpan={6}>
                        {loading ? "Loading live inventory..." : "No inventory data available"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </article>

        <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg xl:col-span-3">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">Real-Time Stock Activity</h3>
          <div className="space-y-3">
            {movements.length ? (
              movements.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-900">
                  <p className="text-sm text-slate-800 dark:text-gray-100">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-gray-400">{formatTimeAgo(item.createdAt)}</p>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
                No recent stock movements
              </p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
};

export default LiveInventory;

