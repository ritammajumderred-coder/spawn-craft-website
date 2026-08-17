import { useEffect } from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, FolderTree, ShoppingBag, Users, Star, TicketPercent, MessageSquare, FileText, Settings, ExternalLink, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/Logo";
import { useStore } from "../context/StoreContext";

const NAV = [
  ["/admin", "Dashboard", LayoutDashboard, true],
  ["/admin/products", "Products", Package],
  ["/admin/categories", "Categories", FolderTree],
  ["/admin/orders", "Orders", ShoppingBag],
  ["/admin/customers", "Customers", Users],
  ["/admin/reviews", "Reviews & Coupons", Star],
  ["/admin/enquiries", "Enquiries", MessageSquare],
  ["/admin/content", "Content", FileText],
  ["/admin/settings", "Settings", Settings],
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const { settings } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) navigate("/auth");
  }, [user, loading, navigate]);

  if (loading || !user) return <div className="py-24 text-center text-sm text-[#5C615E]">Checking access…</div>;
  if (user.role !== "admin") return null;

  return (
    <div className="flex min-h-screen bg-[#F5F2EA]" data-testid="admin-layout">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-[#DCD7CB] bg-[#0d2a1d] lg:flex">
        <div className="p-4"><Logo settings={settings} light /></div>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} data-testid={`admin-nav-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? "bg-[#F5F2EA] text-[#113826]" : "text-[#c9c3b4] hover:bg-[#113826] hover:text-white"}`}>
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-1 p-3">
          <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#c9c3b4] transition-colors hover:text-white" data-testid="admin-view-store-link">
            <ExternalLink className="h-4 w-4" /> View Store
          </Link>
          <button onClick={async () => { await logout(); navigate("/"); }} data-testid="admin-logout-btn"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#c9c3b4] transition-colors hover:text-white">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>
      {/* mobile top nav */}
      <div className="fixed inset-x-0 top-0 z-30 flex gap-1 overflow-x-auto border-b border-[#DCD7CB] bg-[#0d2a1d] p-2 lg:hidden">
        {NAV.map(([to, label, , end]) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${isActive ? "bg-[#F5F2EA] text-[#113826]" : "text-[#c9c3b4]"}`}>
            {label}
          </NavLink>
        ))}
      </div>
      <main className="min-w-0 flex-1 p-4 pt-16 sm:p-6 lg:ml-56 lg:pt-6">
        <Outlet />
      </main>
    </div>
  );
}
