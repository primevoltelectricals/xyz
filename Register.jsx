import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowRight, UserPlus } from "lucide-react";
import { formatApiError } from "@/lib/utils-api";

export default function Register() {
  const { isAuthed, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (isAuthed) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      const u = await register(name, email, password);
      toast.success(`Welcome, ${u.name}`);
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16 md:py-24" data-testid="register-page">
      <div className="text-center mb-8">
        <div className="overline text-gold-400">Create account</div>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white mt-3">Join PrimeVolt</h1>
        <p className="text-white/60 text-sm mt-2">Faster checkout, quotation tracking, and order history.</p>
      </div>

      <form onSubmit={submit} className="glass-card rounded-2xl p-7 md:p-8 space-y-4" data-testid="register-form">
        <div className="flex items-center gap-2 text-white/70 text-xs"><UserPlus size={12} className="text-gold-400" /> New here?</div>
        <div>
          <Label className="text-white/80 text-xs">Full name</Label>
          <Input data-testid="register-name" value={name} onChange={(e) => setName(e.target.value)} className="dark-input mt-1" required />
        </div>
        <div>
          <Label className="text-white/80 text-xs">Email</Label>
          <Input data-testid="register-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="dark-input mt-1" required />
        </div>
        <div>
          <Label className="text-white/80 text-xs">Password</Label>
          <Input data-testid="register-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="dark-input mt-1" required minLength={8} placeholder="Min 8 characters" />
        </div>
        <Button data-testid="register-submit" disabled={loading} type="submit" className="btn-gold w-full rounded-full h-11">
          {loading ? "Creating…" : (<>Create account <ArrowRight size={14} className="ml-1.5" /></>)}
        </Button>
        <div className="text-center text-white/60 text-sm pt-1">
          Already have one? <Link to="/login" data-testid="link-login" className="text-gold-400 hover:underline">Sign in</Link>
        </div>
      </form>
    </div>
  );
}
