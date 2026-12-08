import { Separator } from "@pakfactory/ui/components/separator";

/** The signed-in frame every Workspace page renders inside. */
export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <span className="text-lg font-semibold">PakFactory</span>
        <span className="text-sm text-muted-foreground">Customer Workspace</span>
      </header>
      <Separator />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
    </div>
  );
}
