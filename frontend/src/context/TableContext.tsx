import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { apiFetch, configureApiAuth } from '../lib/api';
import { getSupabaseClient } from '../lib/supabaseClient';
import { extractRollInfo, type RollEntry } from '../utils/rollHelpers';
import {
  TableContext,
  type AuthUserState,
  type GlobalCampaign,
  type LiveRollToast,
  type MonsterQueueItem,
  type TableContextValue,
} from './useTable';

const ACTIVE_CAMPAIGN_KEY = 'tablemvp5e_active_campaign_v1';
const GUEST_PROFILE_KEY = 'tablemvp5e_guest_profile_v1';
const DEFAULT_GUEST_ID = '11111111-1111-1111-1111-111111111111';

export function TableProvider({ children }: { children: ReactNode }) {
  const [campaigns, setCampaigns] = useState<GlobalCampaign[]>([]);
  const [activeCampaignId, setActiveCampaignIdState] = useState<string>(
    () => localStorage.getItem(ACTIVE_CAMPAIGN_KEY) ?? ''
  );

  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserState | null>(null);
  const [guestProfileId, setGuestProfileIdState] = useState<string>(
    () => localStorage.getItem(GUEST_PROFILE_KEY) || DEFAULT_GUEST_ID
  );

  const [liveRollToast, setLiveRollToast] = useState<LiveRollToast | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'offline'>(
    'offline'
  );
  const [queuedMonsters, setQueuedMonsters] = useState<MonsterQueueItem[]>([]);
  const queuedMonstersRef = useRef<MonsterQueueItem[]>([]);

  const setGuestProfileId = useCallback(
    (id: string) => {
      const next = id.trim() || DEFAULT_GUEST_ID;
      localStorage.setItem(GUEST_PROFILE_KEY, next);
      configureApiAuth(
        () => authToken,
        () => authUser?.id ?? next
      );
      setGuestProfileIdState(next);
    },
    [authToken, authUser]
  );

  useEffect(() => {
    configureApiAuth(
      () => authToken,
      () => authUser?.id ?? guestProfileId
    );
  }, [authToken, authUser, guestProfileId]);

  const setActiveCampaignId = useCallback((id: string) => {
    setActiveCampaignIdState(id);
    if (id) localStorage.setItem(ACTIVE_CAMPAIGN_KEY, id);
    else localStorage.removeItem(ACTIVE_CAMPAIGN_KEY);
  }, []);

  const refreshCampaigns = useCallback(async () => {
    const data = await apiFetch<GlobalCampaign[]>('/campaigns');
    setCampaigns(data);
    setActiveCampaignIdState((prev) => {
      if (prev && data.some((c) => c.id === prev)) return prev;
      const fallback = data[0]?.id ?? '';
      if (fallback) localStorage.setItem(ACTIVE_CAMPAIGN_KEY, fallback);
      return fallback;
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      const client = await getSupabaseClient();
      if (!active) return;

      if (client) {
        setSupabase(client);
        const { data } = await client.auth.getSession();
        if (!active) return;
        const session = data.session;
        setAuthToken(session?.access_token ?? null);
        setAuthUser(
          session?.user ? { id: session.user.id, email: session.user.email ?? 'Usuário' } : null
        );
      }

      try {
        await refreshCampaigns();
      } catch {
        // erros são exibidos pelas páginas
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [refreshCampaigns]);

  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthToken(session?.access_token ?? null);
      setAuthUser(
        session?.user ? { id: session.user.id, email: session.user.email ?? 'Usuário' } : null
      );
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !activeCampaignId) return;

    const channel = supabase
      .channel(`table-rolls-${activeCampaignId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rolagens',
          filter: `campanha_id=eq.${activeCampaignId}`,
        },
        (payload) => {
          const row = payload.new as RollEntry;
          const parsed = extractRollInfo(row);
          setLiveRollToast({
            id: row.id,
            expressao: row.expressao,
            total: row.resultado_total,
            natural: parsed.natural,
            isCritSuccess: parsed.isCritSuccess,
            isCritFail: parsed.isCritFail,
          });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeStatus('connected');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setRealtimeStatus('offline');
        else setRealtimeStatus('connecting');
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, activeCampaignId]);

  useEffect(() => {
    if (!liveRollToast) return;
    const timer = setTimeout(() => setLiveRollToast(null), 5000);
    return () => clearTimeout(timer);
  }, [liveRollToast]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new Error('Supabase Auth não configurado');
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    [supabase]
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (!supabase) throw new Error('Supabase Auth não configurado');
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw new Error(error.message);
      if (!data.session) {
        return 'Cadastro criado! Verifique seu e-mail para confirmar a conta.';
      }
      return null;
    },
    [supabase]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const actorId = authUser?.id ?? guestProfileId;

  const joinCampaignByCode = useCallback(
    async (code: string): Promise<GlobalCampaign> => {
      const res = await apiFetch<{ campaign: GlobalCampaign }>('/campaigns/join', {
        method: 'POST',
        body: JSON.stringify({
          codigo_convite: code.trim().toUpperCase(),
          usuario_id: actorId,
        }),
      });
      await refreshCampaigns();
      setActiveCampaignId(res.campaign.id);
      return res.campaign;
    },
    [actorId, refreshCampaigns, setActiveCampaignId]
  );

  const activeCampaign = useMemo(
    () => campaigns.find((c) => c.id === activeCampaignId) ?? null,
    [campaigns, activeCampaignId]
  );

  const userRole: 'mestre' | 'jogador' =
    activeCampaign && activeCampaign.mestre_id === actorId
      ? 'mestre'
      : !activeCampaign && !authUser && guestProfileId === DEFAULT_GUEST_ID
        ? 'mestre'
        : 'jogador';

  const enqueueMonster = useCallback((monster: Omit<MonsterQueueItem, 'id'>) => {
    const item: MonsterQueueItem = {
      ...monster,
      id: `mon-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...queuedMonstersRef.current, item];
    queuedMonstersRef.current = next;
    setQueuedMonsters(next);
  }, []);

  const consumeQueuedMonsters = useCallback(() => {
    const snapshot = queuedMonstersRef.current;
    queuedMonstersRef.current = [];
    setQueuedMonsters([]);
    return snapshot;
  }, []);

  const value: TableContextValue = {
    campaigns,
    activeCampaignId,
    activeCampaign,
    setActiveCampaignId,
    refreshCampaigns,
    authUser,
    actorId,
    guestProfileId,
    setGuestProfileId,
    userRole,
    supabase,
    signIn,
    signUp,
    signOut,
    joinCampaignByCode,
    liveRollToast,
    dismissRollToast: () => setLiveRollToast(null),
    queuedMonsters,
    enqueueMonster,
    consumeQueuedMonsters,
    realtimeStatus,
  };

  return <TableContext.Provider value={value}>{children}</TableContext.Provider>;
}
