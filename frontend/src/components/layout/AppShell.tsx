import type { ReactNode } from 'react';
import { TopNav, type NavTab } from './TopNav';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAuth: (mode: 'auth' | 'join') => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function SideOrnament({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none hidden xl:flex fixed top-28 bottom-8 ${
        side === 'left' ? 'left-5' : 'right-5'
      } w-10 flex-col items-center justify-between py-4 opacity-50 select-none`}
    >
      <div className="h-2.5 w-2.5 rotate-45 border border-amber-400/70 bg-zinc-950/80 shadow-[0_0_8px_rgba(245,158,11,0.3)]" />
      <div className="flex-1 my-3 w-px bg-gradient-to-b from-amber-400/55 via-zinc-500/25 to-amber-400/55" />
      <div className="h-3.5 w-3.5 rotate-45 border border-amber-400/80 bg-amber-500/20 shadow-[0_0_12px_rgba(245,158,11,0.35)]" />
      <div className="flex-1 my-3 w-px bg-gradient-to-b from-amber-400/55 via-zinc-500/25 to-amber-400/55" />
      <div className="h-2.5 w-2.5 rotate-45 border border-amber-400/70 bg-zinc-950/80 shadow-[0_0_8px_rgba(245,158,11,0.3)]" />
    </div>
  );
}

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenAuth,
  title,
  subtitle,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-transparent text-zinc-100 flex flex-col">
      <TopNav activeTab={activeTab} onSelectTab={onSelectTab} onOpenAuth={onOpenAuth} />
      <SideOrnament side="left" />
      <SideOrnament side="right" />

      <main className="flex-1 w-full bg-transparent px-4 sm:px-6 py-8">
        <div className="mx-auto max-w-6xl space-y-7">
          <div className="text-center space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-zinc-100 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
              {title}
            </h1>
            {subtitle && <p className="text-xs sm:text-sm text-zinc-400">{subtitle}</p>}
            <div className="mx-auto flex max-w-xs items-center justify-center gap-3 pt-1">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-400/50" />
              <span className="h-2 w-2 rotate-45 border border-amber-400/80 bg-amber-500/30" />
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-400/50" />
            </div>
          </div>

          <div key={activeTab} className="arcane-enter flex flex-col items-center">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
