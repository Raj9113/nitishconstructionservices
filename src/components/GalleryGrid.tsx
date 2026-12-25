"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { GalleryImage } from "@/lib/gallery";

// Bento layout for the home page (pattern repeats every 6 images).
const BENTO = [
  "col-span-2 row-span-2",
  "",
  "",
  "col-span-2",
  "col-span-2 md:col-span-2",
  "col-span-2 md:col-span-2",
];

export default function GalleryGrid({
  images,
  variant = "masonry",
}: {
  images: GalleryImage[];
  variant?: "bento" | "masonry";
}) {
  const [active, setActive] = useState<number | null>(null);

  const tile = (img: GalleryImage, i: number) => (
    <button
      key={img.src}
      type="button"
      onClick={() => setActive(i)}
      className={`group relative block w-full overflow-hidden rounded-2xl bg-ink-800 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ${
        variant === "bento" ? `h-full ${BENTO[i % BENTO.length]}` : "mb-4 break-inside-avoid"
      }`}
      aria-label={`Open ${img.title}`}
    >
      {variant === "bento" ? (
        <Image
          src={img.src}
          alt={img.title}
          fill
          sizes="(min-width:768px) 50vw, 100vw"
          className="object-cover transition duration-700 group-hover:scale-105"
        />
      ) : (
        // Natural aspect ratio for a true masonry look.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={img.src}
          alt={img.title}
          loading="lazy"
          decoding="async"
          className="h-auto w-full transition duration-700 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/10 to-transparent opacity-70 transition group-hover:opacity-100" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
        <div className="translate-y-1 transition group-hover:translate-y-0">
          <p className="text-[11px] font-semibold tracking-widest text-gold-400 uppercase">{img.category}</p>
          <p className="mt-1 font-display text-base font-semibold text-white sm:text-lg">{img.title}</p>
        </div>
        <span className="grid h-10 w-10 shrink-0 scale-75 place-items-center rounded-full bg-gold-500 text-ink-950 opacity-0 transition group-hover:scale-100 group-hover:opacity-100">
          <Expand className="h-4 w-4" />
        </span>
      </div>
      <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/10 transition ring-inset group-hover:ring-gold-500/60" />
    </button>
  );

  return (
    <>
      {variant === "bento" ? (
        <div className="grid grid-flow-dense auto-rows-[180px] grid-cols-2 gap-4 sm:auto-rows-[220px] md:grid-cols-4">
          {images.map(tile)}
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">{images.map(tile)}</div>
      )}

      {active !== null && (
        <Lightbox images={images} index={active} onChange={setActive} onClose={() => setActive(null)} />
      )}
    </>
  );
}

function Lightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: GalleryImage[];
  index: number;
  onChange: (i: number) => void;
  onClose: () => void;
}) {
  const img = images[index];
  const touchX = useRef<number | null>(null);
  const prev = useCallback(() => onChange((index - 1 + images.length) % images.length), [index, images.length, onChange]);
  const next = useCallback(() => onChange((index + 1) % images.length), [index, images.length, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, prev, next]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={img.title}
      className="fixed inset-0 z-[60] flex flex-col bg-ink-950/95 backdrop-blur-md"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-4 text-white sm:px-8" onClick={(e) => e.stopPropagation()}>
        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-400 uppercase">{img.category}</p>
          <p className="font-display text-lg font-semibold">{img.title}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-white/60">
            {index + 1} / {images.length}
          </span>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/10 p-2 hover:bg-white/20">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-4 pb-8 sm:px-20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img.src}
          alt={img.title}
          className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => (e.stopPropagation(), prev())}
              aria-label="Previous"
              className="absolute left-2 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white hover:bg-gold-500 hover:text-ink-950 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={(e) => (e.stopPropagation(), next())}
              aria-label="Next"
              className="absolute right-2 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white hover:bg-gold-500 hover:text-ink-950 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
