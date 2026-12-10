import { createContext, useContext } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface GlobalCampaign {
  id: string;
  nome: string;
  descricao: string | null;
  mestre_id: string;
  versao_regra: '2014' | '2024';
  codigo_convite: string;
  criado_em: string;
}

export interface MonsterQueueItem {
  id: string;
  name: string;
  cr: string;
  ac: number;
  hp: number;
  dexMod: number;
  sizePx?: number;
}

export interface LiveRollToast {
  id: string;
  expressao: string;
  total: number;
  natural: number;
  isCritSuccess: boolean;
  isCritFail: boolean;
}

export interface AuthUserState {
  id: string;
  email: string;
}

export interface TableContextValue {
  campaigns: GlobalCampaign[];
  activeCampaignId: string;
  activeCampaign: GlobalCampaign | null;
  setActiveCampaignId: (id: string) => void;
  refreshCampaigns: () => Promise<void>;
  authUser: AuthUserState | null;
  actorId: string;
  guestProfileId: string;
  setGuestProfileId: (id: string) => void;
  userRole: 'mestre' | 'jogador';
  supabase: SupabaseClient | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  joinCampaignByCode: (code: string) => Promise<GlobalCampaign>;
  liveRollToast: LiveRollToast | null;
  dismissRollToast: () => void;
  queuedMonsters: MonsterQueueItem[];
  enqueueMonster: (monster: Omit<MonsterQueueItem, 'id'>) => void;
  consumeQueuedMonsters: () => MonsterQueueItem[];
  realtimeStatus: 'connecting' | 'connected' | 'offline';
}

export const TableContext = createContext<TableContextValue | null>(null);

export function useTable(): TableContextValue {
  const ctx = useContext(TableContext);
  if (!ctx) throw new Error('useTable deve ser usado dentro de TableProvider');
  return ctx;
}
