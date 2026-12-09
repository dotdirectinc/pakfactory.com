import type { ReactNode } from "react";
import { SETTINGS_COPY } from "@/lib/copy/settings";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">
        {SETTINGS_COPY.profileTab}
      </h1>
      <div>{children}</div>
    </div>
  );
}
