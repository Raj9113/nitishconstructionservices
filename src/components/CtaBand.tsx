import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { RoofMark } from "./icons";

export default function CtaBand() {
  return (
    <section className="bg-white px-4 pb-24 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-gold-400 via-gold-500 to-gold-600 px-8 py-14 sm:px-14">
        <RoofMark className="absolute -right-10 -bottom-10 h-64 w-64 text-ink-950/10" />
        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-ink-950 sm:text-4xl">Ready to build your dream home?</h2>
            <p className="mt-3 text-lg text-ink-900/75">
              Get a free consultation and a detailed estimate. No obligation — just honest advice.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/#contact"
              className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-7 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-ink-800"
            >
              Get Free Quote <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={site.phoneHref}
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink-950 px-7 py-3 font-semibold text-ink-950 transition hover:-translate-y-0.5 hover:bg-ink-950/10"
            >
              <Phone className="h-4 w-4" /> {site.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
