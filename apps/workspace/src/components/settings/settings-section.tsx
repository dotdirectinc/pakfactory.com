import type { ReactNode } from "react";

type SettingsSectionProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
};

/** Shared section card frame used across all Settings tabs. */
export function SettingsSection({ title, action, children }: SettingsSectionProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center justify-between gap-4 border-b border-border bg-muted/40 px-4 py-2">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {action ? <div>{action}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}
