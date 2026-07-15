import { useAuth } from "@/lib/auth";
import { Navigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { User, Mail, LogOut, ShieldCheck } from "lucide-react";

export default function Account() {
  const { user, loading, logout, isAdmin } = useAuth();
  if (loading) return <div className="min-h-[50vh] grid place-items-center text-white/60" data-testid="account-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: "/account" }} />;

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 md:py-24" data-testid="account-page">
      <div className="overline text-gold-400">Your account</div>
      <h1 className="font-display text-3xl md:text-5xl font-extrabold text-white mt-3">Hello, {user.name}</h1>

      <div className="mt-10 glass-card rounded-2xl p-6 md:p-8">
        <div className="flex items-center gap-4">
          {user.picture ? (
            <img src={user.picture} alt={user.name} className="w-16 h-16 rounded-full border border-white/10 object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gold-500/15 border border-gold-500/30 grid place-items-center text-gold-400 font-display font-extrabold text-xl">
              {user.name?.[0]?.toUpperCase() || "U"}
            </div>
          )}
          <div>
            <div className="text-white font-display text-xl font-bold">{user.name}</div>
            <div className="text-white/60 text-sm flex items-center gap-2 mt-1"><Mail size={13} className="text-gold-400" /> {user.email}</div>
            <div className="text-white/60 text-xs mt-1.5 uppercase tracking-widest">{user.role}</div>
          </div>
        </div>

        <div className="mt-8 grid sm:grid-cols-2 gap-3">
          {isAdmin && (
            <Link to="/admin/dashboard" data-testid="account-admin-link" className="glass-card rounded-xl p-4 flex items-center gap-3 hover:border-gold-500/40 border border-transparent">
              <ShieldCheck className="text-gold-400" size={18} />
              <div>
                <div className="text-white text-sm font-medium">Admin console</div>
                <div className="text-white/50 text-xs">Manage products & projects</div>
              </div>
            </Link>
          )}
          <Link to="/quote" className="glass-card rounded-xl p-4 flex items-center gap-3 hover:border-gold-500/40 border border-transparent">
            <User className="text-gold-400" size={18} />
            <div>
              <div className="text-white text-sm font-medium">Request a quotation</div>
              <div className="text-white/50 text-xs">Get pricing for a project</div>
            </div>
          </Link>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6">
          <Button data-testid="account-logout" onClick={logout} className="btn-ghost-gold bg-transparent rounded-full h-10 px-5"><LogOut size={14} className="mr-1.5" /> Sign out</Button>
        </div>
      </div>
    </div>
  );
}
