import { useEffect, useState } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import { demoBranches } from "../services/demoData";

const BranchManagementPage = () => {
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({ branchName: "", location: "", manager: "", contactNumber: "" });

  const enrichBranches = async (baseBranches) => {
    if (!baseBranches.length) {
      return demoBranches.map((branch, index) => ({ ...branch, totalInventory: 320 + index * 90 }));
    }

    const inventoryTotals = await Promise.all(
      baseBranches.map(async (branch) => {
        const res = await api.get(`/api/inventory/branch/${branch._id}`).catch(() => ({ data: [] }));
        const totalInventory = (res.data || []).reduce((sum, row) => sum + Number(row.quantity || 0), 0);
        return { branchId: branch._id, totalInventory };
      })
    );

    return baseBranches.map((branch) => ({
      ...branch,
      totalInventory: inventoryTotals.find((item) => item.branchId === branch._id)?.totalInventory || 0,
    }));
  };

  const loadBranches = async () => {
    const { data } = await api.get("/api/branches").catch(() => ({ data: [] }));
    setBranches(await enrichBranches(data || []));
  };

  useEffect(() => {
    loadBranches();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post("/api/branches", { ...form, manager: form.manager || null });
    setForm({ branchName: "", location: "", manager: "", contactNumber: "" });
    loadBranches();
  };

  const handleDelete = async (id) => {
    await api.delete(`/api/branches/${id}`);
    loadBranches();
  };

  const handleUpdate = async (branch) => {
    const branchName = window.prompt("Branch Name", branch.branchName);
    if (branchName === null) return;
    const location = window.prompt("City", branch.location);
    if (location === null) return;
    const contactNumber = window.prompt("Contact Number", branch.contactNumber);
    if (contactNumber === null) return;
    const manager = window.prompt("Manager User ID (leave empty to unassign)", branch.manager?._id || "");
    if (manager === null) return;

    await api.put(`/api/branches/${branch._id}`, { branchName, location, contactNumber, manager: manager || null });
    loadBranches();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
        <h2 className="text-lg font-bold">Add Branch</h2>
        <p className="mt-1 text-sm text-slate-500">Create branch locations and assign managers.</p>
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 md:grid-cols-2">
          <input placeholder="Branch Name" value={form.branchName} onChange={(e) => setForm((p) => ({ ...p, branchName: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="City" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="Contact Number" value={form.contactNumber} onChange={(e) => setForm((p) => ({ ...p, contactNumber: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" required />
          <input placeholder="Manager User ID (optional)" value={form.manager} onChange={(e) => setForm((p) => ({ ...p, manager: e.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2" />
          <button className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white md:col-span-2">Create Branch</button>
        </form>
      </div>

      <DataTable
        columns={[
          { key: "branchName", label: "Branch Name" },
          { key: "location", label: "City" },
          { key: "manager", label: "Manager", render: (value) => value?.name || "Unassigned" },
          { key: "contactNumber", label: "Contact" },
          { key: "totalInventory", label: "Total Inventory", render: (value) => `${Number(value).toLocaleString()} units` },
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
        rows={branches}
      />
    </div>
  );
};

export default BranchManagementPage;
