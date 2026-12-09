import type { ReactNode } from "react";
import { AuthSplitLayout } from "@pakfactory/auth-ui/auth-split-layout";
import { AUTH_LINKS } from "@/lib/copy/auth";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthSplitLayout
      homeHref={AUTH_LINKS.home}
      logo={<span className="text-lg font-semibold tracking-tight">PakFactory</span>}
      testimonial={{
        quote: "Your requests, quotes and company details, in one place.",
        attribution: "PakFactory Workspace",
        variant: "primary",
      }}
    >
      {children}
    </AuthSplitLayout>
  );
}
