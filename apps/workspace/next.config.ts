import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(appDir, "../..");

loadEnvConfig(repoRoot, undefined, undefined, true);
const fromRoot = { ...process.env };

loadEnvConfig(appDir, undefined, undefined, true);

for (const [key, value] of Object.entries(fromRoot)) {
  if (process.env[key] === undefined && value !== undefined) {
    process.env[key] = value;
  }
}

// Same rule as allowsIndexing() in src/lib/workspace/env.ts.
function shouldSendNoIndexHeader(): boolean {
  return !(process.env.VERCEL_ENV === "production" && process.env.WORKSPACE_INDEXABLE === "true");
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: repoRoot,
  transpilePackages: ["@pakfactory/ui", "@pakfactory/auth-ui"],
  turbopack: {
    resolveAlias: {
      "@pakfactory/ui/globals.css": join(repoRoot, "packages/ui/src/globals.css"),
    },
  },
  async headers() {
    if (!shouldSendNoIndexHeader()) {
      return [];
    }
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
