import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const paymentId = params.get("payment_id");

  return (
    <div className="max-w-3xl mx-auto px-6 py-24 text-center" data-testid="checkout-success-page">
      <div className="glass-card rounded-2xl p-12" data-testid="payment-paid">
        <CheckCircle2 className="mx-auto text-brand-400" size={48} />
        <div className="font-display text-3xl text-white mt-4 font-extrabold">Payment successful</div>
        {paymentId && <div className="text-white/60 mt-3 text-sm break-all">Payment ID: {paymentId}</div>}
        <div className="text-white/60 mt-3">Our team has been notified and will reach out to confirm dispatch.</div>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/store"><Button className="btn-gold rounded-full h-11 px-6">Continue shopping</Button></Link>
          <Link to="/"><Button variant="ghost" className="btn-ghost-gold rounded-full h-11 px-6 bg-transparent">Home</Button></Link>
        </div>
      </div>
    </div>
  );
}
