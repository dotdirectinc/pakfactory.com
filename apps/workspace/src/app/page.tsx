import { WorkspaceShell } from "@/components/shell/workspace-shell";

export default function HomePage() {
  return (
    <WorkspaceShell>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome to your PakFactory workspace</h1>
      <p className="mt-2 text-muted-foreground">Sign-in and your requests arrive here soon.</p>
    </WorkspaceShell>
  );
}
