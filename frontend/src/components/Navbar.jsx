import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const ThemeIcon = ({ dark }) =>
  dark ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { themeMode, toggleTheme, isDark } = useTheme();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between rounded-2xl bg-white px-5 py-4 shadow-panel transition-all duration-500 dark:border dark:border-gray-700 dark:bg-gray-800">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-gray-50">Service Desk Style Operations Console</h2>
        <p className="text-sm text-slate-500 dark:text-gray-400">Real-time branch operations and stock visibility</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow transition-all duration-200 hover:bg-slate-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
        >
          <ThemeIcon dark={themeMode === "dark"} />
          {isDark ? "Dark Mode" : "Light Mode"}
        </button>
        <div className="text-right">
          <p className="text-sm font-semibold text-slate-800 dark:text-gray-100">{user?.name}</p>
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-gray-400">{user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-slate-700 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
