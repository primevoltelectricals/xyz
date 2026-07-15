import { ShieldCheck, Award, Briefcase, GraduationCap, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function About() {
  return (
    <div data-testid="about-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="grid lg:grid-cols-12 gap-14 items-start">
        <div className="lg:col-span-7">
          <div className="overline text-gold-400">About Primevolt</div>
          <h1 className="font-display text-4xl md:text-6xl font-semibold text-white mt-4 tracking-tight leading-tight">
            An engineering-first electrical contractor built for scale.
          </h1>
          <div className="mt-8 space-y-5 text-white/70 leading-relaxed text-base md:text-lg">
            <p>
              Primevolt Electricals is a Gujarat-based electrical, MEPF and infrastructure contracting firm working
              across some of India&apos;s most demanding public and industrial projects. Our teams have delivered
              works for the Narendra Modi Stadium, Mumbai–Ahmedabad Metro, Jaipur Airport, Dholera Smart City and
              major private clients such as Godrej and AMD.
            </p>
            <p>
              We combine deep field discipline with a governance-first delivery model — every project is engineered
              on paper before a single cable is laid. That&apos;s how we protect timelines, budgets and, most
              importantly, safety on site.
            </p>
            <p className="text-white">
              Our mission: to be the most reliable execution partner for large-format electrical and MEPF work in
              western India.
            </p>
          </div>
          <div className="mt-10 flex gap-3">
            <Link to="/quote"><Button className="btn-gold rounded-full h-11 px-6" data-testid="about-quote-cta">Request a quote <ArrowRight size={14} className="ml-2" /></Button></Link>
            <Link to="/projects"><Button variant="ghost" className="btn-ghost-gold rounded-full h-11 px-6 bg-transparent" data-testid="about-projects-cta">See our projects</Button></Link>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="glass-card rounded-2xl p-6 md:p-8 card-lift">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-navy-900 flex items-center justify-center font-display font-bold text-2xl">
                GP
              </div>
              <div>
                <div className="text-white font-display font-semibold text-lg">Ghanshyam Prajapati</div>
                <div className="overline text-gold-400 mt-1">Project Head</div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-3 text-sm text-white/70">
              <div className="flex gap-3"><GraduationCap size={18} className="text-gold-400 mt-0.5" /><span>B-Tech, Electrical Engineering</span></div>
              <div className="flex gap-3"><ShieldCheck size={18} className="text-gold-400 mt-0.5" /><span>Government-approved Electrical Supervisor</span></div>
              <div className="flex gap-3"><Briefcase size={18} className="text-gold-400 mt-0.5" /><span>Project delivery lead — MEPF, cable systems, panels</span></div>
              <div className="flex gap-3"><Award size={18} className="text-gold-400 mt-0.5" /><span>Track record on stadium, metro & airport works</span></div>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-24">
        <div className="overline text-gold-400">Why choose us</div>
        <h2 className="font-display text-3xl md:text-5xl font-semibold text-white mt-3 tracking-tight max-w-3xl">
          Safety, scale, and a supervisor who signs off.
        </h2>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {[
            { title: "Certified supervision", desc: "Every site is led by a government-approved electrical supervisor accountable for compliance and safety." },
            { title: "Large-scale experience", desc: "From metro corridors to airport terminals — we’ve delivered on projects most contractors will never see." },
            { title: "MEPF under one roof", desc: "Mechanical, Electrical, Plumbing and Fire-fighting delivered by one accountable team." },
            { title: "Government + private", desc: "Trusted by public infrastructure clients and Fortune-scale private developers alike." },
            { title: "In-house execution", desc: "We don’t sub-out core work. Our crews, our tooling, our accountability." },
            { title: "Documentation-first", desc: "SLDs, cable schedules, load calcs and testing reports — every project handed over with full documentation." },
          ].map((f, i) => (
            <div key={f.title} data-testid={`why-choose-${i}`} className="glass-card rounded-2xl p-6 card-lift">
              <div className="text-gold-400 font-display font-semibold text-lg">0{i + 1}</div>
              <div className="text-white font-semibold mt-2">{f.title}</div>
              <div className="text-white/60 text-sm mt-2 leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
