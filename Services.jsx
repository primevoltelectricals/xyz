import { SERVICES } from "@/data/site";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Services() {
  return (
    <div data-testid="services-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="max-w-3xl">
        <div className="overline text-gold-400">Capabilities</div>
        <h1 className="font-display text-4xl md:text-6xl font-semibold text-white mt-4 tracking-tight leading-tight">
          Full-stack electrical & MEPF services.
        </h1>
        <p className="mt-6 text-white/70 text-lg leading-relaxed">
          Every capability below is delivered in-house by our own crews and engineers — from small commercial fit-outs
          to multi-crore infrastructure works.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {SERVICES.map((s, i) => (
          <div key={s.slug} data-testid={`services-list-${s.slug}`} className="glass-card rounded-2xl p-7 card-lift relative">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-lg bg-gold-500/10 border border-gold-500/25 flex items-center justify-center text-gold-400">
                <s.icon size={22} />
              </div>
              <div className="overline text-white/40">0{i + 1 < 10 ? `0${i + 1}` : i + 1}</div>
            </div>
            <h3 className="font-display text-xl font-semibold text-white mt-6">{s.title}</h3>
            <p className="text-white/60 text-sm mt-2 leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-20 flex flex-wrap items-center justify-between gap-6 glass-card rounded-2xl p-8 md:p-10">
        <div>
          <div className="overline text-gold-400">Need a specific scope?</div>
          <div className="font-display text-2xl md:text-3xl text-white mt-2">Send us your BOQ or drawings.</div>
        </div>
        <Link to="/quote"><Button className="btn-gold rounded-full h-11 px-6" data-testid="services-quote-cta">Request quotation <ArrowRight size={14} className="ml-2" /></Button></Link>
      </div>
    </div>
  );
}
