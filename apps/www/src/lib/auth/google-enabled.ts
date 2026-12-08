/**
 * `workspace` branch: Google sign-in stays hidden. The existing button signs in through
 * Supabase, which the platform session does not recognise; the platform Google flow
 * (`/customer/auth/google/*`) is behind its own switch in PLAT-133.
 */
export const GOOGLE_SIGN_IN_ENABLED = false;
