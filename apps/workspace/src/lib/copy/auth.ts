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
};
