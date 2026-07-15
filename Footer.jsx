import { Link } from "react-router-dom";
import { COMPANY } from "@/data/site";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer data-testid="site-footer" className="mt-24 border-t border-white/10 bg-navy-900/80 relative overflow-hidden">
      <div className="absolute inset-0 grid-lines opacity-30 pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-16 relative">
        <div className="grid md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <div className="flex items-center gap-4 mb-5">
              <img src="/pv-logo.png" alt="PrimeVolt Electricals" className="h-14 w-auto object-contain drop-shadow-[0_4px_14px_rgba(212,175,55,0.3)]" />
              <div>
                <div className="font-display text-xl font-extrabold text-white leading-tight">PrimeVolt Electricals</div>
                <div className="overline text-gold-400 mt-1.5">Engineering the grid of tomorrow</div>
              </div>
            </div>
            <p className="text-sm text-white/60 max-w-md leading-relaxed">
              A premium electrical, MEPF and infrastructure contracting company delivering large-scale industrial,
              commercial and government projects across India — from stadiums and metros to airports and smart cities.
            </p>
          </div>

          <div>
            <div className="overline text-brand-400 mb-4">Explore</div>
            <ul className="space-y-2 text-sm">
              {[
                ["Home", "/"],
                ["About", "/about"],
                ["Services", "/services"],
                ["Projects", "/projects"],
                ["Store", "/store"],
                ["Get Quotation", "/quote"],
                ["Contact", "/contact"],
              ].map(([label, to]) => (
                <li key={to}>
                  <Link data-testid={`footer-link-${label.toLowerCase().replace(/\s/g, "-")}`} to={to} className="text-white/70 hover:text-brand-400 transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="overline text-brand-400 mb-4">Reach Us</div>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex gap-3"><MapPin size={16} className="mt-0.5 flex-shrink-0 text-brand-400" /><span>{COMPANY.address}</span></li>
              <li className="flex gap-3"><Mail size={16} className="mt-0.5 flex-shrink-0 text-brand-400" /><a href={`mailto:${COMPANY.email}`} className="hover:text-brand-400">{COMPANY.email}</a></li>
              {COMPANY.phones.map((p) => (
                <li key={p.raw} className="flex gap-3">
                  <Phone size={16} className="mt-0.5 flex-shrink-0 text-brand-400" />
                  <a href={`tel:${p.raw}`} className="hover:text-brand-400">{p.name} — {p.number}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 text-xs text-white/40 flex flex-col sm:flex-row justify-between gap-3">
          <div>© {new Date().getFullYear()} PrimeVolt Electricals. All rights reserved.</div>
          <div>Government-approved Electrical Supervisor · MEPF & EPC Contractor</div>
        </div>
      </div>
    </footer>
  );
}
