import type { NextConfig } from "next";

// Full-stack server mode enabled so Next.js server-side Proxy/Middleware
// and cookie-based @supabase/ssr authentication protect /dashboard and /api/*.
const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
