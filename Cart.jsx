import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/lib/cart";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";

export default function Cart() {
  const { items, total, setQty, remove, clear } = useCart();
  const [loading, setLoading] = useState(false);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const navigate = useNavigate();

  const checkout = async () => {
    if (items.length === 0) return;
    if (!customer.name || !customer.email || !customer.phone) {
      toast.error("Please fill your details");
      return;
    }
    if (!window.Razorpay) {
      toast.error("Payment gateway not loaded. Please refresh.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/checkout/order", {
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
        customer_email: customer.email,
        customer_name: customer.name,
        customer_phone: customer.phone,
      });

      const options = {
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        order_id: data.order_id,
        name: "PrimeVolt Electricals",
        description: `Order for ${items.length} item(s)`,
        image: "/pv-logo.png",
        prefill: {
          name: customer.name,
          email: customer.email,
          contact: customer.phone,
        },
        theme: { color: "#D4AF37" },
        handler: async (response) => {
          try {
            await api.post("/checkout/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clear();
            toast.success("Payment successful");
            navigate(`/checkout/success?order_id=${response.razorpay_order_id}&payment_id=${response.razorpay_payment_id}`);
          } catch (err) {
            toast.error(err.response?.data?.detail || "Verification failed");
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        toast.error(resp.error?.description || "Payment failed");
      });
      rzp.open();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="cart-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="overline text-brand-400">Cart</div>
      <h1 className="font-display text-4xl md:text-5xl font-extrabold text-white mt-3 tracking-tight">Review your order</h1>

      {items.length === 0 ? (
        <div className="mt-16 glass-card rounded-2xl p-14 text-center" data-testid="cart-empty">
          <ShoppingBag size={40} className="mx-auto text-white/30" />
          <div className="mt-4 text-white/70">Your cart is empty.</div>
          <Link to="/store" className="mt-6 inline-block"><Button className="btn-gold rounded-full h-11 px-6">Browse store</Button></Link>
        </div>
      ) : (
        <div className="mt-10 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((i) => (
              <div key={i.id} data-testid={`cart-item-${i.id}`} className="glass-card rounded-2xl p-4 flex gap-4 items-center">
                <img src={i.image} alt={i.name} className="w-24 h-24 object-cover rounded-xl border border-white/10" />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium truncate">{i.name}</div>
                  <div className="text-brand-400 mt-1">₹{i.price.toLocaleString("en-IN")} <span className="text-white/40 text-xs">/ {i.unit}</span></div>
                </div>
                <div className="inline-flex items-center border border-white/15 rounded-full overflow-hidden">
                  <button onClick={() => setQty(i.id, i.quantity - 1)} className="w-9 h-9 grid place-items-center text-white/70"><Minus size={12} /></button>
                  <div className="w-9 text-center text-white text-sm" data-testid={`cart-qty-${i.id}`}>{i.quantity}</div>
                  <button onClick={() => setQty(i.id, i.quantity + 1)} className="w-9 h-9 grid place-items-center text-white/70"><Plus size={12} /></button>
                </div>
                <button data-testid={`cart-remove-${i.id}`} onClick={() => remove(i.id)} className="w-9 h-9 grid place-items-center text-white/40 hover:text-red-400">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button onClick={clear} className="text-sm text-white/40 hover:text-white/70" data-testid="cart-clear">Clear cart</button>
          </div>

          <aside className="glass-card rounded-2xl p-6 md:p-8 h-fit">
            <div className="overline text-brand-400">Order Summary</div>
            <div className="mt-6 flex justify-between text-white">
              <span>Subtotal</span><span data-testid="cart-subtotal">₹{total.toLocaleString("en-IN")}</span>
            </div>
            <div className="text-white/50 text-xs mt-1">Taxes calculated at Razorpay checkout.</div>

            <div className="mt-6 space-y-3">
              <div>
                <Label className="text-white/70 text-xs">Your name</Label>
                <Input data-testid="checkout-name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className="dark-input mt-1" />
              </div>
              <div>
                <Label className="text-white/70 text-xs">Email</Label>
                <Input data-testid="checkout-email" type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} className="dark-input mt-1" />
              </div>
              <div>
                <Label className="text-white/70 text-xs">Phone</Label>
                <Input data-testid="checkout-phone" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} className="dark-input mt-1" />
              </div>
            </div>

            <Button data-testid="checkout-submit" disabled={loading} onClick={checkout} className="btn-gold w-full rounded-full h-11 mt-6">
              {loading ? "Opening…" : "Pay with Razorpay"}
            </Button>
            <div className="text-white/40 text-[11px] mt-3 text-center">Secure payments powered by Razorpay</div>
          </aside>
        </div>
      )}
    </div>
  );
}
