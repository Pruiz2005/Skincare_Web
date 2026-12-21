import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Fotos de productos de Open Beauty Facts (CC BY-SA 3.0).
    remotePatterns: [{ protocol: "https", hostname: "images.openbeautyfacts.org", pathname: "/images/products/**" }],
  },
  partialPrefetching: true,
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
