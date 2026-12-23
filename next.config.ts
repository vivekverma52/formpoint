import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a second build (e.g. a production check) run beside `next dev` without both writing to .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // Tree-shake barrel imports from our own component index.
    optimizePackageImports: ["@/components/ui"],
  },
  eslint: {
    // Lint runs in CI as its own step; never block a production build on it.
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
