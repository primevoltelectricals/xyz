import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Mail, CheckCircle2, ArrowLeft } from "lucide-react";
import { formatApiError } from "@/lib/utils-api";

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(formatApiError(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16 md:py-24" data-testid="forgot-password-page">
      <div className="text-center mb-8">
        <div className="overline text-gold-400">Password reset</div>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white mt-3">Forgot password?</h1>
      </div>

      {sent ? (
        <div className="glass-card rounded-2xl p-8 text-center" data-testid="forgot-success">
          <CheckCircle2 className="mx-auto text-gold-400" size={40} />
          <div className="text-white font-display text-xl mt-3">Check your inbox</div>
          <div className="text-white/60 text-sm mt-2">If an account exists for <span className="text-white">{email}</span>, we sent a reset link. The link expires in 1 hour.</div>
          <Link to="/login" className="inline-flex items-center gap-2 text-gold-400 text-sm mt-6 hover:underline"><ArrowLeft size={14} /> Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="glass-card rounded-2xl p-7 md:p-8 space-y-4" data-testid="forgot-form">
          <div className="flex items-center gap-2 text-white/70 text-xs"><Mail size={12} className="text-gold-400" /> We&apos;ll email you a reset link</div>
          <div>
            <Label className="text-white/80 text-xs">Email</Label>
            <Input data-testid="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="dark-input mt-1" required />
          </div>
          <Button data-testid="forgot-submit" disabled={loading} type="submit" className="btn-gold w-full rounded-full h-11">
            {loading ? "Sending…" : "Send reset link"}
          </Button>
          <div className="text-center text-white/60 text-sm">
            <Link to="/login" data-testid="link-back-to-login" className="text-gold-400 hover:underline">Back to sign in</Link>
          </div>
        </form>
      )}
    </div>
  );
}
