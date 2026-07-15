import { useCallback, useEffect, useRef, useState } from "react";
import { api, BACKEND_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload, Image as ImageIcon } from "lucide-react";

const EMPTY = { name: "", category: "", description: "", price: 0, image: "", stock: 100, unit: "piece" };

export default function AdminProducts() {
  const { authFetch } = useAuth();
  const [products, setProducts] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/products");
      setProducts(data);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to load");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setEditingId(null); setOpen(true); };
  const openEdit = (p) => { setForm({ name: p.name, category: p.category, description: p.description, price: p.price, image: p.image, stock: p.stock, unit: p.unit }); setEditingId(p.id); setOpen(true); };

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/admin/upload", fd, authFetch({ headers: { "Content-Type": "multipart/form-data" } }));
      setForm((f) => ({ ...f, image: `${BACKEND_URL}${data.url}` }));
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.name || !form.category || !form.price || !form.image) { toast.error("Name, category, price and image are required"); return; }
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), stock: parseInt(form.stock) || 0 };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload, authFetch());
        toast.success("Product updated");
      } else {
        await api.post("/admin/products", payload, authFetch());
        toast.success("Product added");
      }
      setOpen(false);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.delete(`/admin/products/${id}`, authFetch());
      toast.success("Deleted");
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Delete failed");
    }
  };

  return (
    <div data-testid="admin-products">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="overline text-brand-400">Store</div>
          <h1 className="font-display text-3xl font-extrabold text-white mt-2">Products</h1>
          <div className="text-white/60 text-sm mt-1">{products.length} items · manage catalogue</div>
        </div>
        <Button data-testid="add-product-btn" onClick={openNew} className="btn-gold rounded-full h-10 px-5"><Plus size={16} className="mr-1.5" /> Add product</Button>
      </div>

      <div className="mt-8 glass-card rounded-2xl overflow-hidden">
        <table className="w-full text-sm" data-testid="products-table">
          <thead className="bg-white/[0.03] text-white/60">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Image</th>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-right px-4 py-3 font-medium">Price</th>
              <th className="text-right px-4 py-3 font-medium w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} data-testid={`product-row-${p.id}`} className="border-t border-white/5 hover:bg-white/[0.02]">
                <td className="px-4 py-3"><img src={p.image} alt={p.name} className="w-12 h-12 rounded-lg object-cover border border-white/10" /></td>
                <td className="px-4 py-3 text-white">{p.name}</td>
                <td className="px-4 py-3 text-white/70">{p.category}</td>
                <td className="px-4 py-3 text-right text-brand-400">₹{p.price.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1">
                    <button data-testid={`edit-product-${p.id}`} onClick={() => openEdit(p)} className="w-8 h-8 grid place-items-center rounded-md text-white/60 hover:text-white hover:bg-white/5"><Pencil size={14} /></button>
                    <button data-testid={`delete-product-${p.id}`} onClick={() => remove(p.id)} className="w-8 h-8 grid place-items-center rounded-md text-white/60 hover:text-red-400 hover:bg-white/5"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={5} className="text-center py-12 text-white/50">No products</td></tr>}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-navy-800 border-white/10 text-white max-w-2xl" data-testid="product-dialog">
          <DialogHeader><DialogTitle className="font-display text-xl">{editingId ? "Edit product" : "Add product"}</DialogTitle></DialogHeader>
          <div className="grid md:grid-cols-2 gap-4 py-2">
            <div>
              <Label className="text-white/80 text-xs">Name *</Label>
              <Input data-testid="product-name-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Category *</Label>
              <Input data-testid="product-category-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Price (₹) *</Label>
              <Input data-testid="product-price-input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Unit</Label>
              <Input data-testid="product-unit-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Stock</Label>
              <Input data-testid="product-stock-input" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Image URL *</Label>
              <div className="flex gap-2 mt-1">
                <Input data-testid="product-image-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="dark-input flex-1" placeholder="https://... or upload →" />
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                <Button type="button" data-testid="product-upload-btn" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost-gold bg-transparent rounded-md h-10 px-3">
                  <Upload size={14} className="mr-1" /> {uploading ? "…" : "Upload"}
                </Button>
              </div>
              {form.image && (
                <div className="mt-2 rounded-lg overflow-hidden border border-white/10 w-20 h-20"><img src={form.image} alt="preview" className="w-full h-full object-cover" /></div>
              )}
            </div>
            <div className="md:col-span-2">
              <Label className="text-white/80 text-xs">Description</Label>
              <Textarea data-testid="product-description-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="dark-input mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)} className="btn-ghost-gold bg-transparent rounded-full h-10 px-5">Cancel</Button>
            <Button data-testid="product-save-btn" onClick={save} disabled={saving} className="btn-gold rounded-full h-10 px-5">{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
