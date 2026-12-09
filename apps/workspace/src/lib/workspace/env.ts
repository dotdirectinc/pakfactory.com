/**
 * True only when search engines may index the workspace: a Vercel production deployment with
 * `WORKSPACE_INDEXABLE=true`. Everything else sends noindex, including the demo host, which is
 * the production deployment of its Vercel project. `next.config.ts` repeats this rule for the
 * `X-Robots-Tag` header.
 */
export function allowsIndexing(): boolean {
  return process.env.VERCEL_ENV === "production" && process.env.WORKSPACE_INDEXABLE === "true";
}
