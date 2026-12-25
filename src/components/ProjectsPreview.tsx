import Link from "next/link";
import { ArrowRight, ImagePlus } from "lucide-react";
import type { GalleryImage } from "@/lib/gallery";
import GalleryGrid from "./GalleryGrid";

/** Home-page project showcase: a bento-style grid of the latest 6 photos. */
export default function ProjectsPreview({ images }: { images: GalleryImage[] }) {
  return (
    <section id="projects" className="bg-ink-900 py-24 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="eyebrow !text-gold-400">Our Work</span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Projects We&apos;re Proud Of</h2>
            <p className="mt-4 text-lg text-white/60">
              A glimpse of homes and buildings we have built, renovated and finished for our clients.
            </p>
          </div>
          {images.length > 0 && (
            <Link href="/gallery/" className="btn-outline shrink-0">
              View All Projects <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="mt-14">
          {images.length > 0 ? (
            <GalleryGrid images={images.slice(0, 6)} variant="bento" />
          ) : (
            <EmptyGallery />
          )}
        </div>
      </div>
    </section>
  );
}

export function EmptyGallery() {
  return (
    <div className="grid auto-rows-[180px] grid-cols-2 gap-4 md:grid-cols-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={`bg-blueprint grid place-items-center rounded-2xl border border-dashed border-gold-500/25 bg-ink-800 text-center ${
            i === 0 ? "col-span-2 row-span-2" : ""
          } ${i === 3 ? "md:col-span-2" : ""}`}
        >
          <div className="px-4 text-white/40">
            <ImagePlus className="mx-auto h-8 w-8 text-gold-500/60" />
            {i === 0 && <p className="mt-3 text-sm">Project photos coming soon</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
