import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // Cached deal answers outlive a deployment; new code must not read shapes the old code saved (modules/deals/cached.ts).
  env: { BUILD_KEY: process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()) },
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [{ source: "/:path*", headers: STATIC_SECURITY_HEADERS }];
  },
};

export default nextConfig;
