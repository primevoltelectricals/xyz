import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ShoppingBag, Plus } from "lucide-react";
import { toast } from "sonner";

export default function Store() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(["All"]);
  const [category, setCategory] = useState("All");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const { add } = useCart();

  useEffect(() => {
    (async () => {
      try {
        const [pRes, cRes] = await Promise.all([api.get("/products"), api.get("/products/categories")]);
        setProducts(pRes.data);
        setCategories(["All", ...cRes.data]);
      } catch (e) {
        toast.error("Failed to load products");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const list = useMemo(() => {
    return products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (q && !p.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [products, category, q]);

  return (
    <div data-testid="store-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="max-w-3xl">
        <div className="overline text-gold-400">Store</div>
        <h1 className="font-display text-4xl md:text-6xl font-semibold text-white mt-4 tracking-tight leading-tight">
          Materials & tools, straight from our supply chain.
        </h1>
        <p className="mt-6 text-white/70 text-lg leading-relaxed">
          Wires, MCBs, cable trays, CCTV, fire safety, HVAC and instruments — sourced for our own projects and now
          available to yours.
        </p>
      </div>

      <div className="mt-10 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <Input
            data-testid="store-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products…"
            className="pl-9 bg-surface border-white/10 text-white placeholder:text-white/40 h-11"
          />
        </div>
        <div className="flex flex-wrap gap-2" data-testid="store-categories">
          {categories.map((c) => (
            <button
              key={c}
              data-testid={`category-${c.toLowerCase().replace(/[\s&]/g, "-")}`}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 text-xs rounded-full border transition-colors ${
                category === c ? "bg-gold-500 border-gold-500 text-navy-900" : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-16 text-white/60" data-testid="store-loading">Loading products…</div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {list.map((p) => (
            <article key={p.id} data-testid={`product-card-${p.id}`} className="glass-card rounded-2xl overflow-hidden card-lift">
              <Link to={`/store/${p.id}`} className="block relative aspect-[4/3] overflow-hidden">
                <img src={p.image} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute top-3 left-3 overline text-gold-400 bg-navy-900/70 backdrop-blur px-2.5 py-1 rounded-full border border-white/10">
                  {p.category}
                </div>
              </Link>
              <div className="p-5">
                <Link to={`/store/${p.id}`} className="font-display text-white font-semibold leading-snug hover:text-gold-400 transition-colors line-clamp-2">
                  {p.name}
                </Link>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <div className="text-gold-400 font-semibold">₹{p.price.toLocaleString("en-IN")}</div>
                    <div className="text-white/40 text-xs">per {p.unit}</div>
                  </div>
                  <Button
                    data-testid={`add-to-cart-${p.id}`}
                    onClick={() => { add(p, 1); toast.success("Added to cart"); }}
                    className="btn-gold rounded-full h-9 px-3 text-xs"
                  >
                    <Plus size={14} className="mr-1" /> Add
                  </Button>
                </div>
              </div>
            </article>
          ))}
          {list.length === 0 && (
            <div className="col-span-full text-center py-20 text-white/50" data-testid="store-empty">
              <ShoppingBag className="mx-auto mb-3 opacity-40" />
              No products match your search.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
