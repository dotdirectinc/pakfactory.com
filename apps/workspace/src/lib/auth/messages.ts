import { ApiError } from "@/lib/customer-api/errors";

/**
 * What the customer reads for each API failure (PLAT-133 section D). Messages never reveal
 * whether an account exists, except `account_exists`, which the API sends only after the
 * code or password proved the customer owns the address.
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Try again or reset your password.",
  code_invalid: "That code is not valid or has expired. Request a new one.",
  email_not_confirmed: "Confirm your email first. Enter the code we sent you, or request a new one.",
  password_invalid: "Choose a stronger password: at least 8 characters with upper- and lower-case letters, a number and a symbol.",
  password_reset_required: "Reset your password to continue.",
  account_exists: "This email already belongs to a PakFactory account. Contact us and we'll help you sign in.",
  link_expired: "That account link expired. Sign in again to start over.",
  link_locked: "Too many wrong codes. Sign in again to start over.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  http_403: "Too many attempts. Wait a few minutes and try again.",
  refresh_invalid: "Your session has ended. Sign in again.",
  invalid_request: "Check the details and try again.",
  NOT_PROVISIONED: "We're still setting up your account. Sign out and sign in again.",
};

const FALLBACK = "Something went wrong on our side. Try again in a moment.";

export function messageFor(error: unknown): { code: string; message: string } {
  if (error instanceof ApiError) return { code: error.code, message: MESSAGES[error.code] ?? FALLBACK };
  throw error;
}
