"use client";

import { useMemo, useState } from "react";
import type { GalleryImage } from "@/lib/gallery";
import GalleryGrid from "./GalleryGrid";

/** Full gallery with category filter tabs (categories = sub-folders of /public/projects). */
export default function FilterableGallery({ images }: { images: GalleryImage[] }) {
  const categories = useMemo(() => ["All", ...Array.from(new Set(images.map((i) => i.category)))], [images]);
  const [cat, setCat] = useState("All");
  const shown = cat === "All" ? images : images.filter((i) => i.category === cat);

  return (
    <div>
      {categories.length > 2 && (
        <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={c === cat}
              onClick={() => setCat(c)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                c === cat
                  ? "bg-gold-500 text-ink-950 shadow-lg shadow-gold-500/20"
                  : "border border-white/15 text-white/70 hover:border-gold-400 hover:text-gold-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <GalleryGrid key={cat} images={shown} variant="masonry" />
    </div>
  );
}
