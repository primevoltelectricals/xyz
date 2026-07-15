import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { formatApiError } from "@/lib/utils-api";

export default function ResetPassword() {
  const { resetPassword } = useAuth();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (password !== confirm) { toast.error("Passwords don't match"); return; }
    if (!token) { toast.error("Invalid reset link"); return; }
    setLoading(true);
    try {
      await resetPassword(token, password);
      toast.success("Password reset. You're signed in.");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16 md:py-24" data-testid="reset-password-page">
      <div className="text-center mb-8">
        <div className="overline text-gold-400">New password</div>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white mt-3">Set a new password</h1>
      </div>

      <form onSubmit={submit} className="glass-card rounded-2xl p-7 md:p-8 space-y-4" data-testid="reset-form">
        <div className="flex items-center gap-2 text-white/70 text-xs"><KeyRound size={12} className="text-gold-400" /> Choose a strong password (min 8 chars)</div>
        <div>
          <Label className="text-white/80 text-xs">New password</Label>
          <Input data-testid="reset-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="dark-input mt-1" required minLength={8} />
        </div>
        <div>
          <Label className="text-white/80 text-xs">Confirm password</Label>
          <Input data-testid="reset-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="dark-input mt-1" required minLength={8} />
        </div>
        <Button data-testid="reset-submit" disabled={loading} type="submit" className="btn-gold w-full rounded-full h-11">
          {loading ? "Updating…" : "Update password"}
        </Button>
        <div className="text-center text-white/60 text-sm">
          <Link to="/login" data-testid="link-back-to-login" className="text-gold-400 hover:underline">Back to sign in</Link>
        </div>
      </form>
    </div>
  );
}
