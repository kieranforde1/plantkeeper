'use client';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { BottomNav } from './bottom-nav';
import { SidebarNav } from './sidebar-nav';

export function NavShell({ children }: { children: React.ReactNode }) {
  const isDesktop = useBreakpoint();

  return (
    <div className="flex min-h-screen">
      {isDesktop && <SidebarNav />}
      <main className={`flex-1 min-w-0 ${isDesktop ? 'ml-60' : 'pb-24'}`}>
        {children}
      </main>
      {!isDesktop && <BottomNav />}
    </div>
  );
}
