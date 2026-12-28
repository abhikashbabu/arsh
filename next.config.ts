import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "arsh.appsredx.com", port: "", pathname: "/api/v1/doctors/*/photo", search: "" }],
    minimumCacheTTL: 3600,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
