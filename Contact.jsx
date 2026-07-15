import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { COMPANY } from "@/data/site";
import { Phone, Mail, MapPin, MessageCircle, Clock, CheckCircle2 } from "lucide-react";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.message) {
      toast.error("Please fill all fields");
      return;
    }
    setLoading(true);
    try {
      await api.post("/contact", form);
      setSent(true);
      toast.success("Message sent");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to send");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="contact-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="max-w-3xl">
        <div className="overline text-gold-400">Contact</div>
        <h1 className="font-display text-4xl md:text-6xl font-semibold text-white mt-4 tracking-tight leading-tight">
          Get in touch with the project team.
        </h1>
        <p className="mt-6 text-white/70 text-lg leading-relaxed">
          Reach out for enquiries, site visits, or to discuss a specific requirement. We reply within one business day.
        </p>
      </div>

      <div className="mt-12 grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3">
          {sent ? (
            <div data-testid="contact-success" className="glass-card rounded-2xl p-10 flex items-center gap-4">
              <CheckCircle2 size={40} className="text-gold-400" />
              <div>
                <div className="font-display text-2xl text-white">Message sent.</div>
                <div className="text-white/60 mt-1">We&apos;ll reach out to you shortly.</div>
                <Button className="btn-ghost-gold bg-transparent rounded-full h-10 px-5 mt-5" onClick={() => setSent(false)} data-testid="contact-send-another">Send another</Button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="glass-card rounded-2xl p-6 md:p-10 space-y-5" data-testid="contact-form">
              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <Label className="text-white/80 text-xs mb-2 block">Name</Label>
                  <Input data-testid="contact-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="dark-input" />
                </div>
                <div>
                  <Label className="text-white/80 text-xs mb-2 block">Email</Label>
                  <Input data-testid="contact-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="dark-input" />
                </div>
              </div>
              <div>
                <Label className="text-white/80 text-xs mb-2 block">Phone</Label>
                <Input data-testid="contact-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="dark-input" />
              </div>
              <div>
                <Label className="text-white/80 text-xs mb-2 block">Message</Label>
                <Textarea data-testid="contact-message" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="dark-input" />
              </div>
              <Button data-testid="contact-submit" disabled={loading} type="submit" className="btn-gold rounded-full h-11 px-7">
                {loading ? "Sending…" : "Send Message"}
              </Button>
              <style>{`.dark-input{background:#121418;border-color:rgba(255,255,255,.1);color:#fff}.dark-input::placeholder{color:rgba(255,255,255,.35)}.dark-input:focus{border-color:#D4AF37;outline:none}`}</style>
            </form>
          )}
        </div>

        <aside className="lg:col-span-2 space-y-4">
          <div className="glass-card rounded-2xl p-6" data-testid="contact-info">
            <div className="overline text-gold-400 mb-4">Company</div>
            <div className="text-white font-display text-lg">{COMPANY.name}</div>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              <div className="flex gap-3"><MapPin size={16} className="text-gold-400 mt-0.5 shrink-0" /><span>{COMPANY.address}</span></div>
              <div className="flex gap-3"><Mail size={16} className="text-gold-400 mt-0.5 shrink-0" /><a data-testid="contact-email-link" href={`mailto:${COMPANY.email}`} className="hover:text-gold-400 break-all">{COMPANY.email}</a></div>
              <div className="flex gap-3"><Clock size={16} className="text-gold-400 mt-0.5 shrink-0" /><span>{COMPANY.hours}</span></div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="overline text-gold-400 mb-4">Direct lines</div>
            <div className="space-y-3">
              {COMPANY.phones.map((p) => (
                <div key={p.raw} className="border border-white/10 rounded-xl p-4">
                  <div className="text-white font-medium text-sm">{p.name}</div>
                  <div className="mt-2 flex gap-2">
                    <a data-testid={`call-${p.raw}`} href={`tel:${p.raw}`} className="flex-1 h-9 rounded-full border border-white/15 text-white/80 hover:text-white hover:border-gold-500 grid place-items-center text-xs">
                      <span className="inline-flex items-center gap-1.5"><Phone size={12} /> Call {p.number}</span>
                    </a>
                    <a data-testid={`whatsapp-${p.raw}`} href={`https://wa.me/${p.raw}`} target="_blank" rel="noreferrer" className="w-9 h-9 grid place-items-center rounded-full bg-[#25D366] text-white">
                      <MessageCircle size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-14 rounded-2xl overflow-hidden border border-white/10" data-testid="contact-map">
        <iframe
          title="Primevolt location"
          src={COMPANY.mapEmbed}
          className="w-full h-[420px] border-0 grayscale-[20%]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  );
}
