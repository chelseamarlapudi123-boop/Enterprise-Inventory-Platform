import { NavLink } from "react-router-dom";

const navByRole = {
  admin: [
    { to: "/dashboard", label: "Admin Dashboard", icon: "dashboard" },
    { to: "/branches", label: "Branch Management", icon: "branches" },
    { to: "/products", label: "Product Management", icon: "products" },
    { to: "/inventory", label: "Inventory Management", icon: "inventory" },
    { to: "/live-inventory", label: "Live Inventory Monitor", icon: "live" },
    { to: "/sales", label: "Sales Entry", icon: "sales" },
    { to: "/forecasts", label: "Forecast Alerts", icon: "forecast" },
  ],
  manager: [
    { to: "/inventory", label: "My Inventory", icon: "inventory" },
    { to: "/live-inventory", label: "Live Inventory Monitor", icon: "live" },
    { to: "/sales", label: "Sales Entry", icon: "sales" },
    { to: "/forecasts", label: "Forecast Alerts", icon: "forecast" },
  ],
};

const NavIcon = ({ type }) => {
  const paths = {
    dashboard: "M3 3h8v8H3V3Zm10 0h8v5h-8V3ZM3 13h5v8H3v-8Zm7 3h11v5H10v-5Z",
    branches: "M4 20V4h6v16H4Zm10 0V8h6v12h-6Z",
    products: "M3 7 12 3l9 4-9 4-9-4Zm0 0v10l9 4 9-4V7",
    inventory: "M3 10 12 4l9 6v10H3V10Zm5 10v-6h8v6",
    live: "M12 5v6l4 2M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm3-7-2-2M17 5l2-2",
    sales: "M5 5h14v14H5V5Zm3 9 2-2 2 2 4-4",
    forecast: "M4 19h16M7 15l3-3 3 2 4-5",
  };

  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d={paths[type]} />
    </svg>
  );
};

const Sidebar = ({ role = "manager" }) => {
  const links = navByRole[role] || [];

  return (
    <aside className="w-full border-r border-slate-200 bg-white p-4 transition-all duration-500 dark:border-gray-700 dark:bg-gray-900 lg:w-64">
      <div className="rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 p-4 text-white dark:from-gray-900 dark:to-gray-800">
        <p className="text-xs uppercase tracking-widest text-slate-300">Enterprise</p>
        <h1 className="mt-2 text-lg font-bold leading-tight">Stock Control Platform</h1>
      </div>

      <nav className="mt-6 space-y-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-slate-900 text-white dark:bg-blue-600"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
              }`
            }
          >
            <NavIcon type={link.icon} />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
