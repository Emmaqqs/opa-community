import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  allowedDevOrigins: ['http://127.0.0.1', 'http://127.0.0.1:3000', 'capacitor://localhost', 'http://localhost'],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
