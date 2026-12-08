import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(appDir, "../..");

// Same env loading as apps/admin: the root .env.local fills gaps, the app's own wins.
loadEnvConfig(repoRoot, undefined, undefined, true);
const fromRoot = { ...process.env };
loadEnvConfig(appDir, undefined, undefined, true);
for (const [key, value] of Object.entries(fromRoot)) {
  if (process.env[key] === undefined && value !== undefined) {
    process.env[key] = value;
  }
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: repoRoot,
  transpilePackages: ["@pakfactory/ui"],
  turbopack: {
    resolveAlias: {
      "@pakfactory/ui/globals.css": join(repoRoot, "packages/ui/src/globals.css"),
    },
  },
  async headers() {
    // The Customer Workspace is a signed-in app: no page of it belongs in a search
    // index, on any environment (PLAT-120 asks for noindex outside production at least).
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
