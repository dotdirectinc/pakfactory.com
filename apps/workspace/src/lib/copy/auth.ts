import type { LoginCopy } from "@pakfactory/auth-ui/login-copy";

const POLICY_BASE = "https://pakfactory.com/policies";

export const AUTH_LINKS = {
  home: "https://pakfactory.com",
  terms: `${POLICY_BASE}/terms-of-service`,
  privacy: `${POLICY_BASE}/privacy-policy`,
} as const;

export const LOGIN_COPY: LoginCopy = {
  title: "Welcome back",
  subtitle: "Sign in to your PakFactory workspace",
  continueWithGoogle: "Continue with Google",
  or: "or",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  passwordLabel: "Password",
  forgotPassword: "Forgot password?",
  signIn: "Sign in",
  signingIn: "Signing in…",
  showPassword: "Show password",
  hidePassword: "Hide password",
  noAccount: "Don't have an account?",
  signUp: "Sign up",
  legalPrefix: "By continuing, you agree to PakFactory’s",
  termsOfService: "Terms of Service",
  privacyPolicy: "Privacy Policy",
  legalSuffix: ".",
};

/** Notices passed to /login as `?notice=` after another step. */
export const LOGIN_NOTICES: Record<string, string> = {
  confirmed: "Your email is confirmed. Sign in to continue.",
  password_reset: "Your password was changed. Sign in with the new one.",
  expired: "Your session ended. Sign in again.",
  reauth_google: "For security, sign in again, then link or unlink your Google account.",
  link_expired: "That account link expired. Sign in again to start over.",
  link_locked: "Too many wrong codes. Sign in again to start over.",
};

/** `/link-account`: add the sign-in method the buyer just used to their existing account (PLAT-332). */
export const ACCOUNT_LINK_COPY = {
  title: "You already have an account",
  subtitle: (email: string, method: "google" | "password") =>
    `We sent a code to ${email || "your email"}. Enter it to add ${method === "google" ? "Google" : "a password"} to your account.`,
  codeLabel: "Code",
  submit: "Link and continue",
  submitting: "Linking…",
  resend: "Send a new code",
  resent: "We've sent a new code.",
  footerText: "Not you?",
  footerLink: "Sign in",
  /** The existing account already has a password, so there is nothing to link. */
  hasPassword: "This email already has a PakFactory account. Sign in, or reset your password if you've forgotten it.",
};

/** Shown on /login as `?google=<code>` after "Continue with Google" fails. */
export const GOOGLE_SIGN_IN_ERRORS: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  state_mismatch: "That Google sign-in expired or was already used. Try again.",
  account_exists:
    "This email already has a PakFactory account. Sign in with your password, then link Google in Settings → Profile.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  http_403: "Too many attempts. Wait a few minutes and try again.",
};

export const GOOGLE_SIGN_IN_FALLBACK = "Google sign-in didn't work. Try again, or sign in with your email and password.";
