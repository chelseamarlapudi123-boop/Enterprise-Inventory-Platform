import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";
import DataTable from "../components/DataTable";
import { demoSales } from "../services/demoData";

const SalesEntryPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [form, setForm] = useState({ product: "", branch: "", quantitySold: "", date: "" });
  const [message, setMessage] = useState("");

  const loadSalesHistory = async () => {
    const { data } = await api.get("/api/sales?limit=30").catch(() => ({ data: [] }));
    setSalesHistory((data || []).length ? data : demoSales);
  };

  useEffect(() => {
    const init = async () => {
      if (isAdmin) {
        const [branchRes, productRes] = await Promise.all([
          api.get("/api/branches").catch(() => ({ data: [] })),
          api.get("/api/products").catch(() => ({ data: [] })),
        ]);
        setBranches(branchRes.data || []);
        setProducts((productRes.data || []).length ? productRes.data : demoSales.map((s) => s.product));
      } else if (user?.branch) {
        const invRes = await api.get(`/api/inventory/branch/${user.branch}`).catch(() => ({ data: [] }));
        setProducts((invRes.data || []).map((item) => item.product).filter(Boolean));
        setForm((p) => ({ ...p, branch: user.branch }));
      }
      await loadSalesHistory();
    };
    init();
  }, [isAdmin, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    const payload = {
      product: form.product,
      branch: isAdmin ? form.branch : user.branch,
      quantitySold: Number(form.quantitySold),
      date: form.date || new Date().toISOString(),
    };

    await api.post("/api/sales", payload);
    setMessage("Sale recorded successfully.");
    setForm((p) => ({ ...p, product: "", quantitySold: "", date: "" }));
    await loadSalesHistory();
  };

  const displayRows = useMemo(
    () =>
      salesHistory.slice(0, 10).map((sale, idx) => ({
        id: sale._id || idx,
        date: new Date(sale.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        branch: sale.branch?.branchName || "Unknown",
        product: sale.product?.productName || "Unknown",
        quantity: sale.quantitySold,
        salesValue: sale.salesValue || Number(sale.quantitySold || 0) * Number(sale.product?.price || 0),
      })),
    [salesHistory]
  );

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <h2 className="text-xl font-bold">Sales Entry</h2>
        <p className="mt-1 text-sm text-slate-500">Record branch sales and auto-adjust inventory.</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {isAdmin ? (
            <select value={form.branch} onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2" required>
              <option value="">Select Branch</option>
              {branches.map((branch) => (
                <option key={branch._id} value={branch._id}>{branch.branchName}</option>
              ))}
            </select>
          ) : (
            <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">Branch: restricted to your assigned branch</div>
          )}

          <select value={form.product} onChange={(e) => setForm((p) => ({ ...p, product: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2" required>
            <option value="">Select Product</option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>{product.productName}</option>
            ))}
          </select>

          <input type="number" min="1" placeholder="Quantity Sold" value={form.quantitySold} onChange={(e) => setForm((p) => ({ ...p, quantitySold: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2" required />
          <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2" />

          <button className="w-full rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Record Sale</button>
        </form>

        {message ? <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p> : null}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Recent Sales History</h3>
        <DataTable
          columns={[
            { key: "date", label: "Date" },
            { key: "branch", label: "Branch" },
            { key: "product", label: "Product" },
            { key: "quantity", label: "Quantity" },
            { key: "salesValue", label: "Sales Value", render: (v) => `Rs ${Number(v).toLocaleString()}` },
          ]}
          rows={displayRows}
          emptyText="No sales entries yet"
        />
      </div>
    </div>
  );
};

export default SalesEntryPage;
