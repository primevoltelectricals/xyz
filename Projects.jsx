import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [tag, setTag] = useState("All");

  useEffect(() => { api.get("/projects").then((r) => setProjects(r.data)).catch(() => {}); }, []);

  const tags = useMemo(() => ["All", ...Array.from(new Set(projects.map((p) => p.tag)))], [projects]);
  const list = useMemo(() => (tag === "All" ? projects : projects.filter((p) => p.tag === tag)), [projects, tag]);

  return (
    <div data-testid="projects-page" className="max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="max-w-3xl">
        <div className="overline text-brand-400">Portfolio</div>
        <h1 className="font-display text-4xl md:text-6xl font-extrabold text-white mt-4 tracking-tight leading-tight">
          Projects that define India&apos;s infrastructure.
        </h1>
        <p className="mt-6 text-white/70 text-lg leading-relaxed">
          A selection of major electrical, MEPF and cable system projects delivered by our team across stadiums,
          metros, airports and industrial sites.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap gap-2" data-testid="projects-filters">
        {tags.map((t) => (
          <button
            key={t}
            data-testid={`project-filter-${t.toLowerCase().replace(/[\s/]/g, "-")}`}
            onClick={() => setTag(t)}
            className={`px-4 py-2 rounded-full border text-sm transition-colors ${
              tag === t
                ? "bg-brand-500 border-brand-500 text-white"
                : "border-white/15 text-white/70 hover:text-white hover:border-white/30"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((p, i) => (
          <article key={p.id} data-testid={`project-${p.slug}`} className={`group rounded-2xl overflow-hidden border border-white/10 card-lift bg-surface ${i % 5 === 0 ? "md:col-span-2" : ""}`}>
            <div className={`relative ${i % 5 === 0 ? "aspect-[16/9]" : "aspect-[4/3]"} overflow-hidden`}>
              <img src={p.image} alt={p.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/30 to-transparent" />
              <div className="absolute top-4 left-4 overline text-brand-400 bg-navy-900/60 backdrop-blur px-3 py-1 rounded-full border border-white/10">{p.tag}</div>
            </div>
            <div className="p-6">
              <div className="font-display text-xl text-white font-bold">{p.title}</div>
              <div className="text-white/50 text-sm mt-1">{p.location}</div>
              <div className="text-white/70 text-sm mt-3 leading-relaxed">{p.scope}</div>
            </div>
          </article>
        ))}
        {list.length === 0 && (
          <div className="col-span-full text-center py-20 text-white/50" data-testid="projects-empty">
            No projects to display.
          </div>
        )}
      </div>
    </div>
  );
}
