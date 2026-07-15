import { useState } from "react";
import { useNavigate, useLocation, Navigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { formatApiError } from "@/lib/utils-api";

export default function AdminLogin() {
  const { isAuthed, isAdmin, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/admin/dashboard";

  if (isAuthed && isAdmin) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      if (u.role !== "admin") { toast.error("Not an admin account"); return; }
      toast.success("Signed in");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-900 px-6" data-testid="admin-login-page">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <img src="/pv-logo.png" alt="PrimeVolt" className="h-16 w-auto" />
          <div>
            <div className="font-display font-extrabold text-white text-2xl">PrimeVolt</div>
            <div className="overline text-gold-400 mt-0.5">Owner Admin</div>
          </div>
        </div>
        <form onSubmit={submit} className="glass-card rounded-2xl p-8" data-testid="admin-login-form">
          <div className="flex items-center gap-2 text-white/70 mb-6">
            <Lock size={14} className="text-gold-400" />
            <span className="text-sm">Owner-only access</span>
          </div>
          <div className="space-y-4">
            <div>
              <Label className="text-white/80 text-xs mb-2 block">Email</Label>
              <Input data-testid="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="dark-input" placeholder="admin@primevolt.local" />
            </div>
            <div>
              <Label className="text-white/80 text-xs mb-2 block">Password</Label>
              <Input data-testid="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="dark-input" />
            </div>
          </div>
          <Button data-testid="login-submit" disabled={loading} type="submit" className="btn-gold w-full rounded-full h-11 mt-6">
            {loading ? "Signing in…" : "Sign in"}
          </Button>
          <div className="text-white/40 text-[11px] mt-4 text-center">Secured with JWT</div>
          <div className="mt-4 text-center">
            <Link to="/" className="text-gold-400 text-xs hover:underline" data-testid="admin-back-home">← Back to site</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
