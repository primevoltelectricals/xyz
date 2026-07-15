import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Link } from "react-router-dom";
import { Package, Briefcase, ArrowRight } from "lucide-react";

export default function AdminDashboard() {
  const [products, setProducts] = useState(null);
  const [projects, setProjects] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, pr] = await Promise.all([api.get("/products"), api.get("/projects")]);
        if (cancelled) return;
        setProducts(Array.isArray(p.data) ? p.data.length : 0);
        setProjects(Array.isArray(pr.data) ? pr.data.length : 0);
      } catch (err) {
        console.warn("Dashboard stats failed:", err);
        if (!cancelled) { setProducts(0); setProjects(0); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div data-testid="admin-dashboard">
      <div className="overline text-brand-400">Overview</div>
      <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white mt-3">Welcome back</h1>
      <p className="text-white/60 mt-2">Manage your store inventory and portfolio from here.</p>

      <div className="mt-10 grid md:grid-cols-2 gap-5">
        <Link to="/admin/products" data-testid="dashboard-card-products" className="glass-card rounded-2xl p-6 card-lift">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-lg bg-brand-500/20 grid place-items-center text-brand-400 border border-brand-500/30">
              <Package size={20} />
            </div>
            <div className="font-display text-4xl font-extrabold text-white" data-testid="products-count">{products ?? "…"}</div>
          </div>
          <div className="mt-6 text-white font-semibold">Products</div>
          <div className="text-white/60 text-sm mt-1">Add, edit, and remove items in your store.</div>
          <div className="mt-4 text-brand-400 flex items-center gap-1 text-sm">Manage <ArrowRight size={14} /></div>
        </Link>
        <Link to="/admin/projects" data-testid="dashboard-card-projects" className="glass-card rounded-2xl p-6 card-lift">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-lg bg-brand-500/20 grid place-items-center text-brand-400 border border-brand-500/30">
              <Briefcase size={20} />
            </div>
            <div className="font-display text-4xl font-extrabold text-white" data-testid="projects-count">{projects ?? "…"}</div>
          </div>
          <div className="mt-6 text-white font-semibold">Projects</div>
          <div className="text-white/60 text-sm mt-1">Manage your completed project portfolio.</div>
          <div className="mt-4 text-brand-400 flex items-center gap-1 text-sm">Manage <ArrowRight size={14} /></div>
        </Link>
      </div>
    </div>
  );
}
