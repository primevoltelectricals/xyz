import { Outlet, Link, NavLink, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Package, Briefcase, LogOut } from "lucide-react";

export default function AdminLayout() {
  const { isAuthed, isAdmin, loading, logout, email } = useAuth();
  const navigate = useNavigate();
  if (loading) return <div className="min-h-screen grid place-items-center text-white/60 bg-navy-900">Loading…</div>;
  if (!isAuthed) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const link = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
      isActive ? "bg-brand-500/15 text-white border border-brand-500/30" : "text-white/70 hover:text-white hover:bg-white/5"
    }`;

  return (
    <div className="min-h-screen bg-navy-900 text-white" data-testid="admin-layout">
      <header className="border-b border-white/10 sticky top-0 z-30 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/admin/dashboard" className="flex items-center gap-3">
            <img src="/pv-logo.png" alt="PV" className="h-10 w-auto" />
            <div className="leading-none">
              <div className="font-display font-bold">PrimeVolt Admin</div>
              <div className="text-[10px] tracking-[0.24em] text-gold-400 uppercase mt-1">Owner Console</div>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-white/60 text-xs">{email}</div>
            <Link to="/" className="text-white/60 hover:text-white text-xs">View site →</Link>
            <Button data-testid="admin-logout" onClick={() => { logout(); navigate("/admin/login"); }} className="btn-ghost-gold bg-transparent rounded-full h-9 px-4 text-xs">
              <LogOut size={14} className="mr-1.5" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-8">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2">
          <nav className="space-y-1">
            <NavLink to="/admin/dashboard" data-testid="admin-nav-dashboard" className={link}><LayoutDashboard size={16} /> Dashboard</NavLink>
            <NavLink to="/admin/products" data-testid="admin-nav-products" className={link}><Package size={16} /> Products</NavLink>
            <NavLink to="/admin/projects" data-testid="admin-nav-projects" className={link}><Briefcase size={16} /> Projects</NavLink>
          </nav>
        </aside>
        <main className="col-span-12 md:col-span-9 lg:col-span-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
