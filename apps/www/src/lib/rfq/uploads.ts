/**
 * PLAT-259 AC 5: the platform demo build hides file upload (attachments are PLAT-325; the platform
 * Request API does not take them yet). Set `NEXT_PUBLIC_REQUEST_UPLOADS=off` on that deployment.
 * Public on purpose: it only decides what the form shows, and is inlined at build time.
 */
export const REQUEST_UPLOADS_ENABLED = process.env.NEXT_PUBLIC_REQUEST_UPLOADS !== 'off';
