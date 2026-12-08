import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep visited/prefetched pages for the browser session. A full browser
    // reload clears this memory; the server then fetches fresh public data.
    staleTimes: { dynamic: 31_536_000, static: 31_536_000 },
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
