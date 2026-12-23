import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page is a plain file, so any static host can serve the site for free.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
