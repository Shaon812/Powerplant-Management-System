import type { NextConfig } from "next";

const API_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "date-fns", "recharts"],
  },
  cacheComponents: true,
  // The authenticated shell is client-gated, so URL-specific segments are not
  // prerendered. Partial prefetching's instant-navigation validation does not
  // apply to this SPA-style console.
  partialPrefetching: false,
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${API_TARGET}/api/v1/:path*`,
      },
    ];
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
