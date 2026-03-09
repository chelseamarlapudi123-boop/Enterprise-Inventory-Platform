import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../hooks/useAuth";

const DashboardLayout = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar role={user?.role} />
      <main className="flex-1 p-4 lg:p-6">
        <Navbar />
        <div className="mt-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
