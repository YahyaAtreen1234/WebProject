/**
 * Returns the canonical public origin used by metadata, robots.txt, and the sitemap.
 * Vercel's production domain keeps preview deployments pointed at the live site.
 */
export function getSiteUrl(): URL {
  const configuredUrl =
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.NEXT_PUBLIC_APP_URL?.trim()) ||
    'http://localhost:3000';

  return new URL(configuredUrl);
}

export function hasPublicSiteUrl(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim()
  );
}
