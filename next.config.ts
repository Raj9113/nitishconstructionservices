import type { NextConfig } from "next";

// Static export so the site can be hosted on Cloudflare Pages (output: ./out).
// Note: cacheComponents / partialPrefetching are not supported with static export.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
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
