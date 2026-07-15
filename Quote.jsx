import { useState, useRef } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { SERVICES } from "@/data/site";
import { Upload, CheckCircle2 } from "lucide-react";

export default function Quote() {
  const [form, setForm] = useState({ name: "", company: "", phone: "", email: "", service: "", location: "", description: "" });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const fileRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.email || !form.service || !form.location || !form.description) {
      toast.error("Please complete required fields");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append("file", file);
      await api.post("/quote", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setSent(true);
      toast.success("Quotation request sent");
      setForm({ name: "", company: "", phone: "", email: "", service: "", location: "", description: "" });
      setFile(null);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to submit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="quote-page" className="max-w-5xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="max-w-3xl">
        <div className="overline text-gold-400">Get a quotation</div>
        <h1 className="font-display text-4xl md:text-6xl font-semibold text-white mt-4 tracking-tight leading-tight">
          Let&apos;s scope your project.
        </h1>
        <p className="mt-6 text-white/70 text-lg leading-relaxed">
          Share your requirement below — attach drawings, BOQ or a rough sketch. Our project team will respond
          within 24 business hours.
        </p>
      </div>

      {sent ? (
        <div data-testid="quote-success" className="mt-10 glass-card rounded-2xl p-10 flex items-center gap-4">
          <CheckCircle2 size={40} className="text-gold-400" />
          <div>
            <div className="font-display text-2xl text-white">Received. Thank you.</div>
            <div className="text-white/60 mt-1">Our team will reach out to you shortly at the number and email you provided.</div>
            <Button className="btn-ghost-gold bg-transparent rounded-full h-10 px-5 mt-5" onClick={() => setSent(false)} data-testid="quote-send-another">Send another request</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-10 glass-card rounded-2xl p-6 md:p-10 space-y-5" data-testid="quote-form">
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Full name *"><Input data-testid="quote-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="dark-input" /></Field>
            <Field label="Company / Organization"><Input data-testid="quote-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="dark-input" /></Field>
            <Field label="Phone *"><Input data-testid="quote-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="dark-input" /></Field>
            <Field label="Email *"><Input data-testid="quote-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="dark-input" /></Field>
            <Field label="Service needed *">
              <Select value={form.service} onValueChange={(v) => setForm({ ...form, service: v })}>
                <SelectTrigger data-testid="quote-service" className="dark-input"><SelectValue placeholder="Select service" /></SelectTrigger>
                <SelectContent className="bg-navy-800 border-white/10 text-white">
                  {SERVICES.map((s) => (
                    <SelectItem key={s.slug} value={s.title}>{s.title}</SelectItem>
                  ))}
                  <SelectItem value="Other / Custom">Other / Custom</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Project location *"><Input data-testid="quote-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="dark-input" placeholder="City / Site" /></Field>
          </div>

          <Field label="Project description *">
            <Textarea data-testid="quote-description" rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="dark-input" placeholder="Scope, timeline, size, any specific requirements..." />
          </Field>

          <div>
            <Label className="text-white/80 text-xs mb-2 block">Attach drawing / BOQ (PDF, DWG, image — up to 20MB)</Label>
            <button type="button" onClick={() => fileRef.current?.click()} data-testid="quote-file-picker" className="w-full glass-card rounded-xl border-dashed p-6 flex items-center justify-center gap-3 text-white/70 hover:border-gold-500/40 transition-colors">
              <Upload size={16} className="text-gold-400" />
              {file ? file.name : "Choose file"}
            </button>
            <input
              ref={fileRef}
              data-testid="quote-file-input"
              type="file"
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.zip"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-white/50 text-xs">Your details are shared only with our project team.</div>
            <Button data-testid="quote-submit" disabled={loading} type="submit" className="btn-gold rounded-full h-11 px-7">
              {loading ? "Sending…" : "Send Request"}
            </Button>
          </div>
        </form>
      )}

      <style>{`.dark-input{background:#121418;border-color:rgba(255,255,255,.1);color:#fff}.dark-input::placeholder{color:rgba(255,255,255,.35)}.dark-input:focus{border-color:#D4AF37;outline:none}`}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <Label className="text-white/80 text-xs mb-2 block">{label}</Label>
      {children}
    </div>
  );
}
