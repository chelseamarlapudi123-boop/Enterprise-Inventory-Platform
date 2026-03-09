import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";
import AlertBox from "../components/AlertBox";
import DataTable from "../components/DataTable";

const demoForecast = [
  {
    productName: "Laptop",
    branchName: "Delhi",
    totalSalesLast30Days: 120,
    averageDailySales: 4,
    currentStock: 16,
    daysRemaining: 4,
    alert: "? Laptop stock in Delhi will run out in 4 days.",
  },
  {
    productName: "Printer cartridges",
    branchName: "Hyderabad",
    totalSalesLast30Days: 90,
    averageDailySales: 3,
    currentStock: 18,
    daysRemaining: 6,
    alert: "? Printer cartridges in Hyderabad will run out in 6 days.",
  },
];

const ForecastAlertsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState("");
  const [forecastRows, setForecastRows] = useState([]);
  const [error, setError] = useState("");

  const loadForecast = async (targetBranchId) => {
    if (!targetBranchId) return;

    try {
      setError("");
      const { data } = await api.get(`/api/forecast/${targetBranchId}`);
      const branchName = data.branch?.branchName || "Selected Branch";
      const rows = (data.forecast || []).map((item) => ({
        ...item,
        branchName,
        productName: item.product?.productName || "Unknown Product",
        alert: item.alert
          ? `? ${item.product?.productName || "Product"} stock in ${branchName} will run out in ${Math.max(1, Math.round(item.daysRemaining || 0))} days.`
          : null,
      }));
      setForecastRows(rows.length ? rows : demoForecast);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load forecast");
      setForecastRows(demoForecast);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (isAdmin) {
        const { data } = await api.get("/api/branches").catch(() => ({ data: [] }));
        setBranches(data || []);
        if (data?.[0]?._id) {
          setBranchId(data[0]._id);
          loadForecast(data[0]._id);
        } else {
          setForecastRows(demoForecast);
        }
      } else if (user?.branch) {
        setBranchId(user.branch);
        loadForecast(user.branch);
      } else {
        setForecastRows(demoForecast);
      }
    };

    init();
  }, [isAdmin, user]);

  const alertRows = useMemo(
    () => (forecastRows || []).filter((row) => row.alert),
    [forecastRows]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Forecast Alerts</h2>
          {isAdmin ? (
            <select
              value={branchId}
              onChange={(e) => {
                const next = e.target.value;
                setBranchId(next);
                loadForecast(next);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {branches.map((branch) => (
                <option key={branch._id} value={branch._id}>{branch.branchName}</option>
              ))}
            </select>
          ) : (
            <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">Branch-scoped alerts</span>
          )}
        </div>
      </div>

      {error ? <AlertBox message={error} level="warning" /> : null}

      {alertRows.map((row, idx) => (
        <AlertBox key={idx} message={row.alert} level="warning" />
      ))}

      <DataTable
        columns={[
          { key: "productName", label: "Product" },
          { key: "branchName", label: "Branch" },
          { key: "totalSalesLast30Days", label: "Sales (30d)" },
          { key: "averageDailySales", label: "Avg Daily", render: (v) => Number(v).toFixed(2) },
          { key: "currentStock", label: "Current Stock" },
          { key: "daysRemaining", label: "Days Remaining", render: (v) => (v === null ? "N/A" : Number(v).toFixed(1)) },
        ]}
        rows={forecastRows}
        emptyText="No forecast data"
      />
    </div>
  );
};

export default ForecastAlertsPage;
