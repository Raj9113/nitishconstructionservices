import fs from "node:fs";
import path from "node:path";

// Reads project photos from /public/projects at build time.
//
//   public/projects/my-photo.jpg                → category "Projects"
//   public/projects/residential/duplex-house.jpg → category "Residential"
//
// The file name becomes the caption ("duplex-house" → "Duplex House").
// Prefix with numbers to control order: "01-duplex-house.jpg".

export type GalleryImage = {
  src: string;
  title: string;
  category: string;
};

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const ROOT = path.join(process.cwd(), "public", "projects");

const prettify = (s: string) =>
  s
    .replace(/^\d+[-_.\s]*/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

function walk(dir: string, category: string | null): GalleryImage[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const out: GalleryImage[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, prettify(entry.name)));
    } else if (IMAGE_EXT.has(path.extname(entry.name).toLowerCase())) {
      const rel = path.relative(path.join(process.cwd(), "public"), full);
      out.push({
        src: "/" + rel.split(path.sep).map(encodeURIComponent).join("/"),
        title: prettify(path.parse(entry.name).name) || "Project",
        category: category ?? "Projects",
      });
    }
  }
  return out;
}

export function getGalleryImages(): GalleryImage[] {
  return walk(ROOT, null);
}
