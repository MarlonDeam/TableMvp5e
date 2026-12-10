import {
  BookOpen,
  Crown,
  Dices,
  Flame,
  LayoutDashboard,
  NotebookPen,
  Shield,
  Swords,
  Ticket,
  User,
} from 'lucide-react';
import { useTable } from '../../context/useTable';

export type NavTab =
  | 'dashboard'
  | 'campaigns'
  | 'characters'
  | 'party'
  | 'dice'
  | 'master'
  | 'journal'
  | 'wiki';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAuth: (mode: 'auth' | 'join') => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
  masterOnly?: boolean;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'campaigns', label: 'Campanhas', icon: Swords },
  { id: 'characters', label: 'Personagens', icon: Shield },
  { id: 'party', label: 'Painel do Mestre', icon: Crown, masterOnly: true },
  { id: 'dice', label: 'Rolador de Dados', icon: Dices },
  { id: 'master', label: 'Escudo (Mapa)', icon: Flame, masterOnly: true },
  { id: 'journal', label: 'Diário', icon: NotebookPen },
  { id: 'wiki', label: 'Wiki', icon: BookOpen },
];

export function TopNav({ activeTab, onSelectTab, onOpenAuth }: TopNavProps) {
  const {
    campaigns,
    activeCampaignId,
    setActiveCampaignId,
    authUser,
    guestProfileId,
    userRole,
    realtimeStatus,
  } = useTable();

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.masterOnly || userRole === 'mestre');
  const guestLabel =
    guestProfileId === '22222222-2222-2222-2222-222222222222'
      ? 'Jogador 1'
      : guestProfileId === '33333333-3333-3333-3333-333333333333'
        ? 'Jogador 2'
        : 'Convidado';

  return (
    <header className="sticky top-0 z-30 border-b border-amber-500/15 bg-zinc-950/80 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/20 to-zinc-900/95 text-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.2)]">
              <Flame className="h-4.5 w-4.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-wider text-zinc-100">
                Table<span className="text-amber-400">Mvp</span>5e
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/35 text-amber-300">
                D&amp;D 5e
              </span>
              <span
                title={`Tempo real: ${realtimeStatus}`}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  realtimeStatus === 'connected'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-700/60 bg-zinc-900/70 text-zinc-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    realtimeStatus === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                  }`}
                />
                {realtimeStatus === 'connected' ? 'Ao vivo' : 'Local'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {campaigns.length > 0 && (
              <div className="flex items-center gap-1.5 rounded-xl border border-zinc-700/60 bg-zinc-900/80 px-2.5 py-1 text-xs">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400">Mesa:</span>
                <select
                  value={activeCampaignId}
                  onChange={(e) => setActiveCampaignId(e.target.value)}
                  className="bg-transparent font-semibold text-amber-300 focus:outline-none max-w-44 truncate"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id} className="bg-zinc-950 text-zinc-100">
                      {c.nome}
                    </option>
                  ))}
                </select>
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                  {userRole}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenAuth('join')}
              className="arcane-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
              title="Entrar em campanha com código de convite"
            >
              <Ticket className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Convite</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAuth('auth')}
              className="arcane-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            >
              <User className="h-3.5 w-3.5 text-amber-400" />
              <span className="max-w-28 truncate">
                {authUser ? authUser.email : guestLabel}
              </span>
            </button>
          </div>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-2">
          {visibleNavItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-wide transition ${
                  active ? 'arcane-btn-primary' : 'arcane-btn-secondary'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-100' : 'text-amber-400'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      <div className="relic-divider" />
    </header>
  );
}
