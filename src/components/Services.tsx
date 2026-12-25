import Link from "next/link";
import { ArrowUpRight, Building2, Hammer, Home, PaintRoller, Ruler, Truck, type LucideIcon } from "lucide-react";
import { services } from "@/lib/site";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  building: Building2,
  hammer: Hammer,
  ruler: Ruler,
  truck: Truck,
  paint: PaintRoller,
};

export default function Services() {
  return (
    <section id="services" className="bg-cream py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">What We Do</span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Complete Construction Services Under One Roof
          </h2>
          <p className="mt-4 text-lg text-ink-600/80">
            Whether you are building new, renovating or need materials on site — we handle it end to end.
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => {
            const Icon = ICONS[s.icon];
            return (
              <article
                key={s.title}
                className="group relative overflow-hidden rounded-3xl border border-ink-900/5 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-gold-500/40 hover:shadow-xl hover:shadow-gold-500/10"
              >
                <span className="absolute top-6 right-7 font-display text-5xl font-bold text-ink-900/[0.04] transition group-hover:text-gold-500/15">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-gold-400 transition group-hover:bg-gold-500 group-hover:text-ink-950">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-semibold text-ink-900">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-ink-600/80">{s.text}</p>
                <Link
                  href="/#contact"
                  className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-gold-700 transition group-hover:gap-2"
                >
                  Enquire now <ArrowUpRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
