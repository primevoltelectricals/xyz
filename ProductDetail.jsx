import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ArrowLeft, Minus, Plus, ShieldCheck, Truck, PhoneCall } from "lucide-react";

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const { add } = useCart();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data);
      } catch (e) {
        toast.error("Product not found");
      }
    })();
  }, [id]);

  if (!product) return <div className="max-w-7xl mx-auto px-6 py-24 text-white/60">Loading…</div>;

  return (
    <div data-testid="product-detail" className="max-w-7xl mx-auto px-6 md:px-10 py-12 md:py-20">
      <Link to="/store" className="inline-flex items-center gap-2 text-white/60 hover:text-gold-400 text-sm" data-testid="back-to-store">
        <ArrowLeft size={14} /> Back to store
      </Link>

      <div className="mt-8 grid md:grid-cols-2 gap-10">
        <div className="rounded-2xl overflow-hidden border border-white/10 bg-surface">
          <img src={product.image} alt={product.name} className="w-full aspect-square object-cover" />
        </div>

        <div>
          <div className="overline text-gold-400">{product.category}</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-white mt-3 leading-tight">{product.name}</h1>
          <div className="mt-4 text-3xl font-display text-gold-400">₹{product.price.toLocaleString("en-IN")} <span className="text-sm text-white/40">per {product.unit}</span></div>
          <p className="mt-6 text-white/70 leading-relaxed">{product.description}</p>

          <div className="mt-8 flex items-center gap-4">
            <div className="inline-flex items-center border border-white/15 rounded-full overflow-hidden">
              <button data-testid="qty-decrease" onClick={() => setQty((v) => Math.max(1, v - 1))} className="w-10 h-10 grid place-items-center text-white/70 hover:text-white">
                <Minus size={14} />
              </button>
              <div className="w-10 text-center text-white" data-testid="qty-value">{qty}</div>
              <button data-testid="qty-increase" onClick={() => setQty((v) => v + 1)} className="w-10 h-10 grid place-items-center text-white/70 hover:text-white">
                <Plus size={14} />
              </button>
            </div>
            <Button
              data-testid="detail-add-to-cart"
              onClick={() => { add(product, qty); toast.success(`${qty} × added to cart`); }}
              className="btn-gold rounded-full h-11 px-6"
            >
              Add to Cart
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            {[
              { icon: ShieldCheck, label: "Original & ISI marked" },
              { icon: Truck, label: "Bulk supply available" },
              { icon: PhoneCall, label: "Technical support" },
            ].map((f) => (
              <div key={f.label} className="glass-card rounded-xl p-4 flex items-center gap-3">
                <f.icon size={16} className="text-gold-400" />
                <span className="text-white/70">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
