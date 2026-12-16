import { Brand } from "@/components/layout/brand";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between gap-6 border-r bg-sidebar p-4 md:flex">
        <div className="flex flex-col gap-6">
          <Brand href="/dashboard" />
          <SidebarNav />
        </div>
        <UserMenu />
      </aside>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur md:hidden">
        <MobileNav />
        <Brand href="/dashboard" />
      </header>
      <main className="flex min-w-0 flex-1 flex-col px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
