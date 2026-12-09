/** True only on Vercel production deployments; all other environments send noindex. */
export function isProductionEnvironment(): boolean {
  return process.env.VERCEL_ENV === "production";
}
