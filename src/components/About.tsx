import Image from "next/image";
import { BadgeCheck, Clock, HardHat, IndianRupee } from "lucide-react";
import { highlights, site } from "@/lib/site";
import type { GalleryImage } from "@/lib/gallery";

const ICONS = [HardHat, BadgeCheck, IndianRupee, Clock];

export default function About({ image }: { image?: GalleryImage }) {
  return (
    <section id="about" className="relative overflow-hidden bg-white py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative order-2 lg:order-1">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink-900 shadow-2xl">
            {image ? (
              <Image src={image.src} alt={image.title} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            ) : (
              <div className="bg-blueprint grid h-full place-items-center">
                <Image src="/logo.png" alt="" width={260} height={260} className="w-1/2 rounded-full" />
              </div>
            )}
          </div>
          <div className="absolute -right-4 -bottom-8 max-w-[16rem] rounded-2xl bg-gold-500 p-6 text-ink-950 shadow-xl sm:-right-8">
            <p className="font-display text-lg leading-snug font-bold">“{site.tagline}”</p>
            <p className="mt-2 text-sm font-medium text-ink-900/70">— {site.name}</p>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <span className="eyebrow">About Us</span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Building Homes With Trust, Quality &amp; Care
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-ink-600/80">
            {site.name} is your one-stop solution for construction work and building your dream home. We provide a
            skilled team and the best construction materials to build and design homes that last for generations.
          </p>
          <p className="mt-4 leading-relaxed text-ink-600/80">
            Every project gets the same attention — careful planning, honest estimates, strict quality checks and clear
            communication from the first meeting until the day we hand over the keys.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {highlights.map((h, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <div key={h.title} className="flex gap-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-700 ring-1 ring-gold-200">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-ink-900">{h.title}</h3>
                    <p className="mt-1 text-sm text-ink-600/75">{h.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
