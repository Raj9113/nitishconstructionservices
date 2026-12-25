# Nitish Construction Services — Website

Professional website for **Nitish Construction Services** — *We Build Your Dream Home*.

Built with **Next.js** (static export) + **Tailwind CSS v4**, hosted on **Cloudflare Pages**,
with contact-form enquiries stored in **Supabase**.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site → ./out
```

## Edit content

All text (phone, email, address, services, testimonials…) lives in
[`src/lib/site.ts`](src/lib/site.ts). Change it there and the whole site updates.

## Add project photos

Drop images into `public/projects/`. They appear automatically on the home page and the
**Projects** gallery page.

```
public/projects/
  01-duplex-house.jpg              → "Duplex House"   (category: Projects)
  residential/02-modern-villa.jpg  → "Modern Villa"   (category: Residential)
  commercial/shop-complex.jpg      → "Shop Complex"   (category: Commercial)
```

- The file name becomes the caption; leading numbers control the order.
- Sub-folders become filter tabs on the gallery page.
- The first two photos are used in the hero section, the third in “About Us”.
- Tip: resize photos to ~1600px wide and compress them (e.g. squoosh.app) for fast loading.

## Supabase (contact form)

1. Create a project at supabase.com.
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` → `.env.local` and fill in the URL and anon key
   (Project Settings → API).
4. New enquiries appear in **Table Editor → enquiries**.

If Supabase is not configured, the form sends the enquiry via WhatsApp instead.

## Deploy to Cloudflare Pages

1. Push this repo to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - Framework preset: **Next.js (Static HTML Export)**
   - Build command: `npm run build`
   - Build output directory: `out`
4. Add environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. (Optional) Add your custom domain under **Custom domains**.

The previous single-page site is kept in [`legacy/`](legacy/).
