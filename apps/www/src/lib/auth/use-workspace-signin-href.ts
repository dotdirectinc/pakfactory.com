"use client";

import { useEffect, useState } from "react";
import { workspaceLoginHref } from "@/lib/auth/workspace-signin";

/**
 * Header Sign in href. The site layout cannot read the current URL without making
 * every page dynamic, so the workspace return URL is filled in the browser.
 */
export function useWorkspaceSignInHref(fallback: string): string {
  const [href, setHref] = useState(fallback);
  useEffect(() => {
    setHref(workspaceLoginHref(window.location.href, fallback));
  }, [fallback]);
  return href;
}
