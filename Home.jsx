import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Award, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SERVICES } from "@/data/site";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const MARQUEE = [
  "Narendra Modi Stadium",
  "Mumbai–Ahmedabad Metro",
  "Godrej Project",
  "Ahmedabad Airport",
  "Dholera Smart City",
  "Jaipur Airport",
  "Sanand Industrial Park",
];

export default function Home() {
  const [projects, setProjects] = useState([]);
  useEffect(() => { api.get("/projects").then((r) => setProjects(r.data)).catch(() => {}); }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden noise min-h-[92vh] flex items-center">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=2400&q=80"
            alt="Illuminated circuit board — electrical engineering visual"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/85 to-navy-900/40" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy-900/40 via-transparent to-navy-900/70" />
          <div className="absolute inset-0 grid-lines opacity-40" />
          {/* 3D depth orbs */}
          <div className="depth-orb w-[520px] h-[520px] top-[-120px] left-[-80px] bg-brand-500 animate-float-slow" />
          <div className="depth-orb w-[420px] h-[420px] bottom-[-100px] right-[8%] bg-brand-400 animate-float-slow" style={{ animationDelay: "2s" }} />
          <div className="depth-orb w-[300px] h-[300px] top-[30%] right-[-60px] bg-brand-600 animate-float-slow" style={{ animationDelay: "4s" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 md:px-10 pt-32 pb-24 md:py-40 w-full">
          <div className="max-w-4xl animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-card mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
              <span className="overline text-brand-400">EPC · MEPF · Infrastructure</span>
            </div>
            <div className="overline text-white/70 mb-4">PrimeVolt Electricals</div>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-8xl font-extrabold text-white leading-[0.98] tracking-tight">
              Powering India&apos;s <br />
              <span className="brand-text">landmark infrastructure.</span>
            </h1>
            <p className="mt-8 text-base md:text-lg text-white/70 leading-relaxed max-w-2xl">
              PrimeVolt Electricals delivers premium electrical, MEPF and cable systems for stadiums, metros,
              airports and industrial parks — engineered by government-approved supervisors and executed at scale.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/quote" data-testid="hero-quote-cta">
                <Button className="btn-gold rounded-full h-12 px-7 text-sm">
                  Get Quotation
                  <ArrowRight size={16} className="ml-2" />
                </Button>
              </Link>
              <Link to="/contact" data-testid="hero-contact-cta">
                <Button variant="ghost" className="btn-ghost-gold rounded-full h-12 px-7 text-sm bg-transparent">
                  Get in Touch
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-20 grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl">
            {[
              { icon: Building2, label: "10+ Major Projects", sub: "Delivered across India" },
              { icon: ShieldCheck, label: "Govt.-Approved Supervisor", sub: "Certified electrical engineer" },
              { icon: Award, label: "MEPF · EPC Contractor", sub: "Multi-discipline delivery" },
            ].map((t, i) => (
              <div key={t.label} data-testid={`trust-badge-${i}`} className="glass-card rounded-xl p-5 card-lift">
                <t.icon className="text-brand-400" size={22} />
                <div className="mt-3 text-white font-semibold text-sm">{t.label}</div>
                <div className="text-white/50 text-xs mt-0.5">{t.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 border-y border-white/10 bg-navy-900/60 backdrop-blur">
          <div className="overflow-hidden">
            <div className="flex gap-14 whitespace-nowrap py-4 animate-marquee">
              {[...MARQUEE, ...MARQUEE].map((m, i) => (
                <span key={`${m}-${i}`} className="overline text-white/60 flex items-center gap-14">
                  {m}
                  <span className="w-1 h-1 rounded-full bg-brand-500" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-24 md:py-32">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <div>
            <div className="overline text-brand-400">What we do</div>
            <h2 className="font-display text-4xl md:text-5xl font-extrabold text-white mt-3 tracking-tight max-w-2xl">
              Complete electrical & MEPF systems, engineered end-to-end.
            </h2>
          </div>
          <Link to="/services" data-testid="services-view-all" className="btn-ghost-gold rounded-full px-5 h-10 flex items-center gap-2 text-sm self-start">
            All services <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICES.slice(0, 6).map((s, i) => (
            <div
              key={s.slug}
              data-testid={`service-card-${s.slug}`}
              className={`glass-card rounded-2xl p-6 card-lift relative overflow-hidden ${i === 0 ? "lg:col-span-2 lg:row-span-2" : ""}`}
            >
              <div className="w-11 h-11 rounded-lg bg-brand-500/15 text-brand-400 flex items-center justify-center border border-brand-500/30">
                <s.icon size={20} />
              </div>
              <h3 className={`font-display font-bold text-white mt-5 ${i === 0 ? "text-3xl" : "text-xl"}`}>
                {s.title}
              </h3>
              <p className="text-white/60 text-sm leading-relaxed mt-2">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PROJECTS */}
      <section className="relative py-24 md:py-32 border-y border-white/10 bg-navy-800/40">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
            <div>
              <div className="overline text-brand-400">Featured work</div>
              <h2 className="font-display text-4xl md:text-5xl font-extrabold text-white mt-3 tracking-tight">
                Landmark projects, delivered.
              </h2>
            </div>
            <Link to="/projects" data-testid="projects-view-all" className="btn-ghost-gold rounded-full px-5 h-10 flex items-center gap-2 text-sm self-start">
              View previous projects <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.slice(0, 6).map((p, i) => (
              <Link
                to="/projects"
                key={p.id}
                data-testid={`featured-project-${p.slug}`}
                className={`group relative overflow-hidden rounded-2xl border border-white/10 card-lift ${i === 0 ? "md:col-span-2 lg:col-span-2 md:row-span-2" : ""}`}
              >
                <div className={`relative ${i === 0 ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
                  <img src={p.image} alt={p.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/40 to-transparent" />
                </div>
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <div className="overline text-brand-400 mb-2">{p.tag}</div>
                  <div className="font-display text-white font-bold text-xl leading-tight">{p.title}</div>
                  <div className="text-white/60 text-xs mt-1">{p.location}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-24">
        <div className="relative overflow-hidden rounded-3xl border border-brand-500/30 p-10 md:p-16 noise">
          <div className="absolute inset-0 bg-gradient-to-br from-navy-800 to-navy-900" />
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-8">
            <div className="max-w-2xl">
              <div className="overline text-brand-400">Ready to build?</div>
              <h3 className="font-display text-3xl md:text-5xl font-extrabold text-white mt-3 tracking-tight">
                Talk to our project head about your next site.
              </h3>
              <p className="text-white/60 mt-4">
                From single-panel installations to full MEPF for a metro corridor — we deliver on spec, on time, on safety.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/quote" data-testid="cta-banner-quote"><Button className="btn-gold rounded-full h-12 px-7">Get Quotation</Button></Link>
              <Link to="/contact" data-testid="cta-banner-contact"><Button variant="ghost" className="btn-ghost-gold rounded-full h-12 px-7 bg-transparent">Contact</Button></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
