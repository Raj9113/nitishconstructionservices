import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import { site, whatsappLink } from "@/lib/site";
import type { GalleryImage } from "@/lib/gallery";
import { RoofMark, WhatsAppIcon } from "./icons";

export default function Hero({ images }: { images: GalleryImage[] }) {
  const [main, secondary] = images;

  return (
    <section id="home" className="relative isolate overflow-hidden bg-ink-900 pt-28 pb-20 text-white sm:pt-36 lg:pb-28">
      <div className="bg-blueprint absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute -top-40 -right-40 -z-10 h-[36rem] w-[36rem] rounded-full bg-gold-500/10 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-gold-600/10 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-1.5 text-xs font-semibold tracking-widest text-gold-300 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            Trusted Builders · {site.serviceArea}
          </span>
          <h1 className="mt-6 text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-6xl">
            We Build Your <span className="text-gold-gradient">Dream Home</span> — Strong, Beautiful &amp; On Time
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
            From foundation to finishing, {site.name} delivers complete construction solutions with a skilled team,
            quality materials and honest, transparent pricing.
          </p>

          <ul className="mt-8 grid gap-3 text-sm text-white/80 sm:grid-cols-2">
            {["Free site visit & estimate", "Quality branded materials", "Experienced skilled team", "Regular progress updates"].map(
              (t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-400" /> {t}
                </li>
              ),
            )}
          </ul>

          <div className="mt-10 grid gap-3 sm:flex sm:flex-wrap sm:gap-4">
            <Link href="/#contact" className="btn-gold min-h-[52px] sm:min-w-[200px]">
              Get a Free Quote <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={whatsappLink("Hello, I'd like a quote for a construction project.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline min-h-[52px] sm:min-w-[200px]"
            >
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp Us
            </a>
          </div>
          <a href={site.phoneHref} className="mt-6 inline-flex items-center gap-2 text-sm text-white/60 hover:text-gold-300">
            <Phone className="h-4 w-4" /> Or call us directly: <span className="font-semibold text-white">{site.phone}</span>
          </a>
        </div>

        {/* Visual */}
        <div className="relative mx-auto w-full max-w-lg animate-fade-up [animation-delay:150ms] lg:max-w-none">
          {main ? (
            <div className="relative aspect-[4/5] sm:aspect-[5/5]">
              <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-3xl border-2 border-gold-500/50" />
              <div className="relative h-full overflow-hidden rounded-3xl shadow-2xl shadow-black/50">
                <Image src={main.src} alt={main.title} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent" />
              </div>
              {secondary && (
                <div className="absolute -bottom-8 -left-6 hidden w-2/5 overflow-hidden rounded-2xl border-4 border-ink-900 shadow-2xl sm:block">
                  <div className="relative aspect-square">
                    <Image src={secondary.src} alt={secondary.title} fill sizes="20vw" className="object-cover" />
                  </div>
                </div>
              )}
              <BadgeCard />
            </div>
          ) : (
            <div className="relative grid aspect-square place-items-center">
              <div className="absolute inset-8 rounded-full bg-gold-500/15 blur-3xl" />
              <div className="absolute inset-0 rounded-full border border-gold-500/20" />
              <div className="absolute inset-10 rounded-full border border-dashed border-gold-500/25" />
              <Image src="/logo.png" alt={site.name} width={420} height={420} priority className="relative w-3/4 rounded-full shadow-2xl shadow-black/60 ring-1 ring-gold-500/30" />
              <BadgeCard />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function BadgeCard() {
  return (
    <div className="absolute -top-4 left-0 flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-800/90 p-3 shadow-2xl backdrop-blur sm:right-[-1.5rem] sm:left-auto sm:p-4">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500 text-ink-950 sm:h-12 sm:w-12">
        <RoofMark className="h-8 w-8" />
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Foundation to Finishing</p>
        <p className="text-xs text-white/60">One team. One responsibility.</p>
      </div>
    </div>
  );
}
