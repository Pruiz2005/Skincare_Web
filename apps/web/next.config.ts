import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Fotos de productos de Open Beauty Facts (CC BY-SA 3.0).
    remotePatterns: [{ protocol: "https", hostname: "images.openbeautyfacts.org", pathname: "/images/products/**" }],
  },
  // La tarjeta para compartir lee estas imágenes al vuelo: hay que incluirlas al publicar.
  outputFileTracingIncludes: { "/r/**": ["./assets/tarjeta/*.png"] },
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
