import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import BranchManagementPage from "./pages/BranchManagementPage";
import ProductManagementPage from "./pages/ProductManagementPage";
import InventoryManagementPage from "./pages/InventoryManagementPage";
import LiveInventory from "./pages/LiveInventory";
import SalesEntryPage from "./pages/SalesEntryPage";
import ForecastAlertsPage from "./pages/ForecastAlertsPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import NotFoundPage from "./pages/NotFoundPage";
import { useAuth } from "./hooks/useAuth";

const HomeRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/dashboard" : "/inventory"} replace />;
};

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/dashboard" element={<AdminDashboardPage />} />
            <Route path="/branches" element={<BranchManagementPage />} />
            <Route path="/products" element={<ProductManagementPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin", "manager"]} />}>
            <Route path="/inventory" element={<InventoryManagementPage />} />
            <Route path="/live-inventory" element={<LiveInventory />} />
            <Route path="/sales" element={<SalesEntryPage />} />
            <Route path="/forecasts" element={<ForecastAlertsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
