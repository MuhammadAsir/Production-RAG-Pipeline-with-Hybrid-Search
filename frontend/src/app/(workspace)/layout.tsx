import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/layout/require-auth";
import { WorkspaceProvider } from "@/components/workspace/workspace-provider";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <RequireAuth>
        <WorkspaceProvider mode="user">{children}</WorkspaceProvider>
      </RequireAuth>
    </AppShell>
  );
}
