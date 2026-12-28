import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getGalleryImages } from "@/lib/gallery";
import FilterableGallery from "@/components/FilterableGallery";
import { EmptyGallery } from "@/components/ProjectsPreview";
import CtaBand from "@/components/CtaBand";

export const metadata: Metadata = {
  title: "Our Projects",
  description:
    "Photos of homes and buildings constructed, renovated and finished by Nitish Construction Services.",
};

export default function GalleryPage() {
  const images = getGalleryImages();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink-900 pt-32 pb-24 text-white sm:pt-40">
        <div className="bg-blueprint absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-gold-300"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <div className="mx-auto mt-6 max-w-2xl text-center">
            <span className="eyebrow !text-gold-400">Portfolio</span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
              Our Projects
            </h1>
            <p className="mt-4 text-lg text-white/60">
              Real work from real sites — every photo here is a home or building we&apos;ve
              built with care.
            </p>
          </div>

          <div className="mt-14">
            {images.length > 0 ? (
              <FilterableGallery images={images} />
            ) : (
              <EmptyGallery />
            )}
          </div>
        </div>
      </section>
      <div className="bg-white pt-24">
        <CtaBand />
      </div>
    </>
  );
}
