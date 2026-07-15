import { useCallback, useEffect, useRef, useState } from "react";
import { api, BACKEND_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Upload } from "lucide-react";

const EMPTY = { title: "", location: "", scope: "", tag: "", image: "" };

export default function AdminProjects() {
  const { authFetch } = useAuth();
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setProjects((await api.get("/projects")).data);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to load");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setEditingId(null); setOpen(true); };
  const openEdit = (p) => { setForm({ title: p.title, location: p.location, scope: p.scope, tag: p.tag, image: p.image }); setEditingId(p.id); setOpen(true); };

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
    if (!form.title || !form.location || !form.tag || !form.image) { toast.error("Title, location, tag and image are required"); return; }
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/projects/${editingId}`, form, authFetch());
        toast.success("Project updated");
      } else {
        await api.post("/admin/projects", form, authFetch());
        toast.success("Project added");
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
    if (!window.confirm("Delete this project?")) return;
    try {
      await api.delete(`/admin/projects/${id}`, authFetch());
      toast.success("Deleted");
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Delete failed");
    }
  };

  return (
    <div data-testid="admin-projects">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="overline text-brand-400">Portfolio</div>
          <h1 className="font-display text-3xl font-extrabold text-white mt-2">Projects</h1>
          <div className="text-white/60 text-sm mt-1">{projects.length} entries</div>
        </div>
        <Button data-testid="add-project-btn" onClick={openNew} className="btn-gold rounded-full h-10 px-5"><Plus size={16} className="mr-1.5" /> Add project</Button>
      </div>

      <div className="mt-8 grid md:grid-cols-2 gap-4" data-testid="projects-grid">
        {projects.map((p) => (
          <div key={p.id} data-testid={`project-row-${p.id}`} className="glass-card rounded-2xl overflow-hidden">
            <div className="relative aspect-[16/9] overflow-hidden">
              <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3 overline text-brand-400 bg-navy-900/70 px-2.5 py-1 rounded-full backdrop-blur border border-white/10">{p.tag}</div>
            </div>
            <div className="p-5">
              <div className="font-display text-white font-bold text-lg">{p.title}</div>
              <div className="text-white/50 text-xs mt-1">{p.location}</div>
              <div className="text-white/70 text-sm mt-2 line-clamp-2">{p.scope}</div>
              <div className="mt-4 flex gap-2 justify-end">
                <button data-testid={`edit-project-${p.id}`} onClick={() => openEdit(p)} className="text-brand-400 hover:text-white text-sm inline-flex items-center gap-1"><Pencil size={13} /> Edit</button>
                <button data-testid={`delete-project-${p.id}`} onClick={() => remove(p.id)} className="text-red-400 hover:text-red-300 text-sm inline-flex items-center gap-1 ml-2"><Trash2 size={13} /> Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-navy-800 border-white/10 text-white max-w-2xl" data-testid="project-dialog">
          <DialogHeader><DialogTitle className="font-display text-xl">{editingId ? "Edit project" : "Add project"}</DialogTitle></DialogHeader>
          <div className="grid md:grid-cols-2 gap-4 py-2">
            <div className="md:col-span-2">
              <Label className="text-white/80 text-xs">Title *</Label>
              <Input data-testid="project-title-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Location *</Label>
              <Input data-testid="project-location-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="dark-input mt-1" />
            </div>
            <div>
              <Label className="text-white/80 text-xs">Tag *</Label>
              <Input data-testid="project-tag-input" value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} className="dark-input mt-1" placeholder="e.g., Aviation, Metro / Transit" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-white/80 text-xs">Scope</Label>
              <Textarea data-testid="project-scope-input" rows={3} value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} className="dark-input mt-1" />
            </div>
            <div className="md:col-span-2">
              <Label className="text-white/80 text-xs">Image URL *</Label>
              <div className="flex gap-2 mt-1">
                <Input data-testid="project-image-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="dark-input flex-1" placeholder="https://... or upload →" />
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
                <Button type="button" data-testid="project-upload-btn" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost-gold bg-transparent rounded-md h-10 px-3">
                  <Upload size={14} className="mr-1" /> {uploading ? "…" : "Upload"}
                </Button>
              </div>
              {form.image && (
                <div className="mt-2 rounded-lg overflow-hidden border border-white/10 w-32 h-20"><img src={form.image} alt="preview" className="w-full h-full object-cover" /></div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)} className="btn-ghost-gold bg-transparent rounded-full h-10 px-5">Cancel</Button>
            <Button data-testid="project-save-btn" onClick={save} disabled={saving} className="btn-gold rounded-full h-10 px-5">{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
