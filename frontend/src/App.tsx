import { useState } from 'react';
import { Dices, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { DragonBackdrop } from './components/DragonBackdrop';
import { AppShell } from './components/layout/AppShell';
import type { NavTab } from './components/layout/TopNav';
import { TableProvider } from './context/TableContext';
import { useTable } from './context/useTable';
import { CampaignJournal } from './pages/CampaignJournal';
import { Campaigns } from './pages/Campaigns';
import { Characters } from './pages/Characters';
import { Dashboard } from './pages/Dashboard';
import { DiceRoller } from './pages/DiceRoller';
import { MasterPartyPanel } from './pages/MasterPartyPanel';
import { MasterShield } from './pages/MasterShield';
import { Wiki } from './pages/Wiki';

const tabMeta: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Visão geral das suas mesas e atalhos rápidos',
  },
  campaigns: {
    title: 'Campanhas',
    subtitle: 'Gerencie campanhas, convites e participantes',
  },
  characters: {
    title: 'Personagens',
    subtitle: 'Fichas automatizadas, espaços de magia, condições e descansos para D&D 5e',
  },
  party: {
    title: 'Painel do Mestre',
    subtitle: 'Acompanhe e edite todas as fichas da campanha em tempo real sem grid',
  },
  dice: {
    title: 'Rolador de Dados',
    subtitle: 'Rolagens rápidas, vantagem/desvantagem, expressões compostas e histórico ao vivo',
  },
  master: {
    title: 'Escudo do Mestre (Mapa)',
    subtitle: 'Mapa tático em tela cheia, cenas, névoa parcial, tokens, vida e iniciativa',
  },
  journal: {
    title: 'Diário da Campanha',
    subtitle: 'Anotações da sessão, pistas do grupo e segredos do mestre',
  },
  wiki: {
    title: 'Wiki & Grimório',
    subtitle: 'Criação de ficha, classes, talentos, raças, magias e bestiário',
  },
};

function AppContent() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mapFullScreen, setMapFullScreen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'auth' | 'join' | null>(null);
  const { liveRollToast, dismissRollToast, userRole } = useTable();

  const safeTab: NavTab =
    userRole !== 'mestre' && (activeTab === 'party' || activeTab === 'master')
      ? 'dashboard'
      : activeTab;
  const current = tabMeta[safeTab];

  function handleSelectTab(tab: NavTab) {
    if (tab !== 'master') {
      setMapFullScreen(false);
    }
    setActiveTab(tab);
  }

  if (safeTab === 'master' && mapFullScreen && userRole === 'mestre') {
    return (
      <MasterShield
        isFullScreen={true}
        onExitFullScreen={() => setMapFullScreen(false)}
      />
    );
  }

  return (
    <div className="relative min-h-screen">
      <DragonBackdrop />
      <div className="relative z-10">
        <AppShell
          activeTab={safeTab}
          onSelectTab={handleSelectTab}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          title={current.title}
          subtitle={current.subtitle}
        >
          {safeTab === 'dashboard' && <Dashboard onNavigate={handleSelectTab} />}
          {safeTab === 'campaigns' && <Campaigns />}
          {safeTab === 'characters' && <Characters />}
          {safeTab === 'party' && userRole === 'mestre' && <MasterPartyPanel />}
          {safeTab === 'dice' && <DiceRoller />}
          {safeTab === 'master' && userRole === 'mestre' && (
            <MasterShield
              isFullScreen={false}
              onEnterFullScreen={() => setMapFullScreen(true)}
            />
          )}
          {safeTab === 'journal' && <CampaignJournal />}
          {safeTab === 'wiki' && <Wiki />}
        </AppShell>
      </div>

      {authModalMode && (
        <AuthModal mode={authModalMode} onClose={() => setAuthModalMode(null)} />
      )}

      {liveRollToast && (
        <div
          className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs shadow-2xl backdrop-blur-xl ${
            liveRollToast.isCritFail
              ? 'border-red-500/60 bg-red-950/85 text-red-100'
              : liveRollToast.isCritSuccess
                ? 'border-emerald-500/60 bg-emerald-950/85 text-emerald-100'
                : 'border-amber-400/50 bg-zinc-950/90 text-zinc-100'
          }`}
        >
          <Dices className="h-4 w-4 text-amber-400 shrink-0" />
          <div>
            <div className="font-bold font-mono text-amber-300">{liveRollToast.expressao}</div>
            <div className="text-[11px] text-zinc-300">
              Ao vivo · Natural <strong>{liveRollToast.natural}</strong> · Total{' '}
              <strong className="text-base text-amber-300">{liveRollToast.total}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissRollToast}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <TableProvider>
      <AppContent />
    </TableProvider>
  );
}

export default App;
