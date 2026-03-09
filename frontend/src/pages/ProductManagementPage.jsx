import { useEffect, useState } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import { demoProducts } from "../services/demoData";

const ProductManagementPage = () => {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productId: "", productName: "", category: "", price: "", supplier: "" });

  const withStockLevels = async (productRows) => {
    if (!productRows.length) {
      return demoProducts.map((product, idx) => ({ ...product, stockLevel: 120 + idx * 28 }));
    }

    const branches = (await api.get("/api/branches").catch(() => ({ data: [] }))).data || [];
    const inventoryResponses = await Promise.all(
      branches.map((branch) => api.get(`/api/inventory/branch/${branch._id}`).catch(() => ({ data: [] })))
    );
    const inventoryRows = inventoryResponses.flatMap((res) => res.data || []);

    return productRows.map((product) => ({
      ...product,
      stockLevel: inventoryRows
        .filter((row) => String(row.product?._id || row.product) === String(product._id))
        .reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    }));
  };

  const loadProducts = async () => {
    const { data } = await api.get("/api/products").catch(() => ({ data: [] }));
    setProducts(await withStockLevels(data || []));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post("/api/products", { ...form, price: Number(form.price) });
    setForm({ productId: "", productName: "", category: "", price: "", supplier: "" });
    loadProducts();
  };

  const handleDelete = async (id) => {
    await api.delete(`/api/products/${id}`);
    loadProducts();
  };

  const handleUpdate = async (product) => {
    const productName = window.prompt("Product Name", product.productName);
    if (productName === null) return;
    const category = window.prompt("Category", product.category);
    if (category === null) return;
    const price = window.prompt("Price", String(product.price));
    if (price === null) return;
    const supplier = window.prompt("Supplier", product.supplier);
    if (supplier === null) return;

    await api.put(`/api/products/${product._id}`, { productName, category, price: Number(price), supplier });
    loadProducts();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
        <h2 className="text-lg font-bold">Add Product</h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 md:grid-cols-2">
          <input placeholder="Product ID" value={form.productId} onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="Product Name" value={form.productName} onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="Category" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input type="number" min="0" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="Supplier" value={form.supplier} onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <button className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white md:col-span-2">Create Product</button>
        </form>
      </div>

      <DataTable
        columns={[
          { key: "productName", label: "Product" },
          { key: "category", label: "Category" },
          { key: "price", label: "Price", render: (value) => `Rs ${Number(value).toLocaleString()}` },
          { key: "supplier", label: "Supplier" },
          { key: "stockLevel", label: "Stock Level", render: (value) => `${Number(value).toLocaleString()} units` },
          {
            key: "actions",
            label: "Actions",
            render: (_, row) => (
              <div className="flex gap-2">
                <button onClick={() => handleUpdate(row)} className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white">Edit</button>
                <button onClick={() => handleDelete(row._id)} className="rounded bg-rose-600 px-3 py-1 text-xs font-semibold text-white">Delete</button>
              </div>
            ),
          },
        ]}
        rows={products}
      />
    </div>
  );
};

export default ProductManagementPage;
