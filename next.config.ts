import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // TMDB serves its own fixed sizes, so we map widths to them instead of
    // using Vercel's image optimizer. See lib/media/image-loader.ts.
    loader: "custom",
    loaderFile: "./lib/media/image-loader.ts",
  },
  // Fonts for the generated Open Graph and share images are read from disk.
  // Keys are picomatch globs, so the brackets of [id] are escaped.
  outputFileTracingIncludes: {
    "/q/\\[id\\]/**": ["./assets/fonts/*.woff"],
    "/opengraph-image": ["./assets/fonts/*.woff"],
  },
  // Personal reference folders never ship with the server code.
  outputFileTracingExcludes: {
    "/*": ["./some-personal-quote-collection/**/*", "./inspire/**/*"],
    "/**": ["./some-personal-quote-collection/**/*", "./inspire/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
