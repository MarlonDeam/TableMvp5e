import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
} from 'react';
import { Crown, LogOut, Maximize2, Menu, Skull, X } from 'lucide-react';
import { InitiativeDrawerTab } from '../components/master/InitiativeDrawerTab';
import {
  MapScenesDrawerTab,
  type MapSceneRecord,
} from '../components/master/MapScenesDrawerTab';
import { MasterShieldStage } from '../components/master/MasterShieldStage';
import {
  PlayersHpDrawerTab,
  type ShieldPlayerCharacter,
} from '../components/master/PlayersHpDrawerTab';
import { TokensDrawerTab } from '../components/master/TokensDrawerTab';
import { ToolsDrawerTab } from '../components/master/ToolsDrawerTab';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';
import {
  KIND_STYLES,
  calcAreaLabel,
  calcDistanceMeters,
  mapHistoryReducer,
  type DrawerSection,
  type InitiativeEntry,
  type MapObjectKind,
  type MapSnapshot,
  type SavedToken,
  type ToolMode,
} from '../utils/masterShieldState';

const SAVED_TOKENS_KEY = 'tablemvp5e_saved_tokens_v1';

function getShieldStorageKey(campaignId: string): string {
  return `tablemvp5e_master_shield_v1_${campaignId || 'default'}`;
}

interface MasterShieldProps {
  isFullScreen?: boolean;
  onEnterFullScreen?: () => void;
  onExitFullScreen?: () => void;
}

interface PersistedShieldState {
  snapshot?: MapSnapshot;
  mapUrl?: string;
  mapWidthPx?: number;
  mapHeightPx?: number;
  zoom?: number;
  pan?: { x: number; y: number };
  showGrid?: boolean;
  gridCellPx?: number;
  gridScaleMeters?: number;
  fogEnabled?: boolean;
  entries?: InitiativeEntry[];
  roundNumber?: number;
}

const DEFAULT_SAVED_TOKENS: SavedToken[] = [
  { id: 'tok-chest', name: 'Baú', kind: 'loot', sizePx: 34 },
  { id: 'tok-goblin', name: 'Goblin', kind: 'enemy', sizePx: 36 },
  { id: 'tok-trap', name: 'Armadilha', kind: 'hazard', sizePx: 34 },
  { id: 'tok-pillar', name: 'Pilar', kind: 'object', sizePx: 40 },
];

const DEFAULT_SNAPSHOT: MapSnapshot = {
  markers: [{ id: 'sample-1', label: 'Altar', kind: 'object', xPercent: 50, yPercent: 48, sizePx: 36 }],
  areas: [],
  fogZones: [],
  strokes: [],
  notes: [],
};

function calcDexMod(char: ShieldPlayerCharacter): number {
  if (typeof char.modificadores?.destreza === 'number') return char.modificadores.destreza;
  if (typeof char.destreza === 'number') return Math.floor((char.destreza - 10) / 2);
  return 0;
}

function rollD20WithMod(mod: number): number {
  return Math.floor(Math.random() * 20) + 1 + mod;
}

function loadSavedTokens(): SavedToken[] {
  try {
    const raw = localStorage.getItem(SAVED_TOKENS_KEY);
    if (!raw) return DEFAULT_SAVED_TOKENS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SAVED_TOKENS;
  } catch {
    return DEFAULT_SAVED_TOKENS;
  }
}

function loadPersistedShield(campaignId: string): PersistedShieldState {
  try {
    const raw = localStorage.getItem(getShieldStorageKey(campaignId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PersistedShieldState) : {};
  } catch {
    return {};
  }
}

function mergePlayersIntoInitiative(
  prev: InitiativeEntry[],
  list: ShieldPlayerCharacter[]
): InitiativeEntry[] {
  const existingById = new Map(prev.map((item) => [item.id, item]));
  const playerEntries: InitiativeEntry[] = list.map((ch) => {
    const dexMod = calcDexMod(ch);
    const existing = existingById.get(ch.id);
    return {
      id: ch.id,
      name: ch.nome,
      subtitle: `Nv. ${ch.nivel} · ${ch.classe} · CA ${ch.ca}`,
      kind: 'player',
      dexMod,
      initiative: existing ? existing.initiative : 10 + dexMod,
    };
  });
  const enemies = prev.filter((item) => item.kind === 'enemy');
  return [...playerEntries, ...enemies];
}

export function MasterShield(props: MasterShieldProps) {
  const { activeCampaignId } = useTable();
  return <MasterShieldInner key={activeCampaignId || 'default'} {...props} />;
}

function MasterShieldInner({
  isFullScreen = false,
  onEnterFullScreen,
  onExitFullScreen,
}: MasterShieldProps) {
  const { activeCampaignId, queuedMonsters, consumeQueuedMonsters } = useTable();
  const [initialSaved] = useState<PersistedShieldState>(() =>
    loadPersistedShield(activeCampaignId)
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerSection, setDrawerSection] = useState<DrawerSection>('tools');

  const [characters, setCharacters] = useState<ShieldPlayerCharacter[]>([]);
  const [loadingChars, setLoadingChars] = useState(true);
  const [updatingHpId, setUpdatingHpId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [scenes, setScenes] = useState<MapSceneRecord[]>([]);
  const [activeSceneId, setActiveSceneId] = useState<string>('');
  const [newSceneName, setNewSceneName] = useState<string>('');
  const [savingScene, setSavingScene] = useState(false);

  const [tool, setTool] = useState<ToolMode>('hand');
  const [mapUrl, setMapUrl] = useState<string>(() => initialSaved.mapUrl ?? '');
  const [mapWidthPx, setMapWidthPx] = useState<number>(() => initialSaved.mapWidthPx ?? 760);
  const [mapHeightPx, setMapHeightPx] = useState<number>(() => initialSaved.mapHeightPx ?? 520);
  const [zoom, setZoom] = useState<number>(() => initialSaved.zoom ?? 100);
  const [pan, setPan] = useState<{ x: number; y: number }>(() => initialSaved.pan ?? { x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState<boolean>(() => initialSaved.showGrid ?? true);
  const [gridCellPx, setGridCellPx] = useState<number>(() => initialSaved.gridCellPx ?? 44);
  const [gridScaleMeters, setGridScaleMeters] = useState<number>(
    () => initialSaved.gridScaleMeters ?? 1.5
  );
  const [fogEnabled, setFogEnabled] = useState<boolean>(() => initialSaved.fogEnabled ?? false);

  const [savedTokens, setSavedTokens] = useState<SavedToken[]>(loadSavedTokens);
  const [selectedTokenId, setSelectedTokenId] = useState<string>(
    () => loadSavedTokens()[0]?.id ?? ''
  );
  const [tokenDraftName, setTokenDraftName] = useState<string>('');
  const [tokenDraftKind, setTokenDraftKind] = useState<MapObjectKind>('enemy');
  const [tokenDraftSize, setTokenDraftSize] = useState<number>(36);
  const [tokenDraftImg, setTokenDraftImg] = useState<string>('');

  const [mapState, dispatchMap] = useReducer(mapHistoryReducer, {
    present: {
      ...DEFAULT_SNAPSHOT,
      ...initialSaved.snapshot,
      fogZones: initialSaved.snapshot?.fogZones ?? [],
    },
    past: [],
    future: [],
  });
  const { markers, areas, fogZones, strokes, notes } = mapState.present;
  const [draftNoteText, setDraftNoteText] = useState<string>('Nota');

  const [entries, setEntries] = useState<InitiativeEntry[]>(() => initialSaved.entries ?? []);
  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);
  const [roundNumber, setRoundNumber] = useState<number>(() => initialSaved.roundNumber ?? 1);
  const [enemyName, setEnemyName] = useState<string>('');
  const [enemyInitValue, setEnemyInitValue] = useState<number>(10);
  const [enemyDexMod, setEnemyDexMod] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingMarkerIdRef = useRef<string | null>(null);
  const panningRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const drawingStrokeIdRef = useRef<string | null>(null);
  const rectDragRef = useRef<{
    active: boolean;
    kind: 'area' | 'fog';
    startX: number;
    startY: number;
    currentId: string | null;
  }>({ active: false, kind: 'area', startX: 0, startY: 0, currentId: null });
  const rulerRef = useRef<{ active: boolean; x1: number; y1: number; x2: number; y2: number }>({
    active: false,
    x1: 50,
    y1: 50,
    x2: 50,
    y2: 50,
  });
  const [rulerPreview, setRulerPreview] = useState<{
    active: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const mapObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_TOKENS_KEY, JSON.stringify(savedTokens));
    } catch {
      // ignora erro de quota
    }
  }, [savedTokens]);

  useEffect(() => {
    try {
      const payload: PersistedShieldState = {
        snapshot: mapState.present,
        mapUrl: mapUrl.startsWith('blob:') ? '' : mapUrl,
        mapWidthPx,
        mapHeightPx,
        zoom,
        pan,
        showGrid,
        gridCellPx,
        gridScaleMeters,
        fogEnabled,
        entries,
        roundNumber,
      };
      localStorage.setItem(getShieldStorageKey(activeCampaignId), JSON.stringify(payload));
    } catch {
      // ignora erro de quota
    }
  }, [
    activeCampaignId,
    mapState.present,
    mapUrl,
    mapWidthPx,
    mapHeightPx,
    zoom,
    pan,
    showGrid,
    gridCellPx,
    gridScaleMeters,
    fogEnabled,
    entries,
    roundNumber,
  ]);

  const activeToken = useMemo(
    () => savedTokens.find((t) => t.id === selectedTokenId) ?? savedTokens[0] ?? null,
    [savedTokens, selectedTokenId]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        dispatchMap({ type: e.shiftKey ? 'REDO' : 'UNDO' });
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        dispatchMap({ type: 'REDO' });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      try {
        const charsPath = activeCampaignId
          ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/characters';
        const data = await apiFetch<ShieldPlayerCharacter[]>(charsPath);
        if (!active) return;
        setCharacters(data);
        setEntries((prev) => mergePlayersIntoInitiative(prev, data));
        setError(null);

        if (activeCampaignId) {
          try {
            const loadedScenes = await apiFetch<MapSceneRecord[]>(
              `/scenes?campaignId=${encodeURIComponent(activeCampaignId)}`
            );
            if (active) setScenes(loadedScenes);
          } catch {
            // cenas opcionais caso migration 003 ainda não esteja aplicada
          }
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar personagens');
      } finally {
        if (active) setLoadingChars(false);
      }
    }

    void fetchData();
    return () => {
      active = false;
      if (mapObjectUrlRef.current) URL.revokeObjectURL(mapObjectUrlRef.current);
    };
  }, [activeCampaignId]);

  function handleImportQueuedMonsters() {
    const incoming = consumeQueuedMonsters();
    if (incoming.length === 0) return;

    dispatchMap({ type: 'PUSH_SNAPSHOT' });
    dispatchMap({
      type: 'SET_MARKERS',
      updater: (prev) => [
        ...prev,
        ...incoming.map((mon, index) => ({
          id: `mk-${Date.now()}-${index}`,
          label: mon.name,
          kind: 'enemy' as const,
          xPercent: Math.min(85, 42 + index * 6),
          yPercent: Math.min(85, 45 + index * 4),
          sizePx: mon.sizePx ?? 38,
        })),
      ],
    });

    setEntries((prev) => [
      ...prev,
      ...incoming.map((mon) => ({
        id: `enemy-${mon.id}`,
        name: mon.name,
        subtitle: `ND ${mon.cr} · CA ${mon.ac} · PV ${mon.hp}`,
        kind: 'enemy' as const,
        dexMod: mon.dexMod,
        initiative: rollD20WithMod(mon.dexMod),
      })),
    ]);
  }

  async function handleRefreshCharacters() {
    setLoadingChars(true);
    setError(null);
    try {
      const charsPath = activeCampaignId
        ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
        : '/characters';
      const data = await apiFetch<ShieldPlayerCharacter[]>(charsPath);
      setCharacters(data);
      setEntries((prev) => mergePlayersIntoInitiative(prev, data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar personagens');
    } finally {
      setLoadingChars(false);
    }
  }

  function applySceneState(scene: MapSceneRecord) {
    setActiveSceneId(scene.id);
    if (scene.mapa_url !== null) setMapUrl(scene.mapa_url);
    const st = scene.estado ?? {};
    if (st.snapshot) dispatchMap({ type: 'LOAD_SNAPSHOT', snapshot: st.snapshot });
    if (typeof st.mapWidthPx === 'number') setMapWidthPx(st.mapWidthPx);
    if (typeof st.mapHeightPx === 'number') setMapHeightPx(st.mapHeightPx);
    if (typeof st.zoom === 'number') setZoom(st.zoom);
    if (st.pan) setPan(st.pan);
    if (typeof st.showGrid === 'boolean') setShowGrid(st.showGrid);
    if (typeof st.gridCellPx === 'number') setGridCellPx(st.gridCellPx);
    if (typeof st.gridScaleMeters === 'number') setGridScaleMeters(st.gridScaleMeters);
    if (typeof st.fogEnabled === 'boolean') setFogEnabled(st.fogEnabled);
    if (Array.isArray(st.entries)) setEntries(st.entries);
    if (typeof st.roundNumber === 'number') setRoundNumber(st.roundNumber);
  }

  async function handleSaveScene(e: FormEvent) {
    e.preventDefault();
    if (!activeCampaignId) return;

    const estadoPayload = {
      snapshot: mapState.present,
      mapWidthPx,
      mapHeightPx,
      zoom,
      pan,
      showGrid,
      gridCellPx,
      gridScaleMeters,
      fogEnabled,
      entries,
      roundNumber,
    };

    try {
      setSavingScene(true);
      setError(null);
      const cleanMapUrl = mapUrl.startsWith('blob:') ? null : mapUrl || null;

      if (activeSceneId && !newSceneName.trim()) {
        const updated = await apiFetch<MapSceneRecord>(`/scenes/${activeSceneId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            mapa_url: cleanMapUrl,
            estado: estadoPayload,
          }),
        });
        setScenes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      } else {
        const name = newSceneName.trim() || `Cena ${scenes.length + 1}`;
        const created = await apiFetch<MapSceneRecord>('/scenes', {
          method: 'POST',
          body: JSON.stringify({
            campanha_id: activeCampaignId,
            nome: name,
            mapa_url: cleanMapUrl,
            estado: estadoPayload,
          }),
        });
        setScenes((prev) => [created, ...prev]);
        setActiveSceneId(created.id);
        setNewSceneName('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cena');
    } finally {
      setSavingScene(false);
    }
  }

  async function handleDeleteScene(id: string) {
    try {
      setError(null);
      await apiFetch<void>(`/scenes/${id}`, { method: 'DELETE' });
      setScenes((prev) => prev.filter((s) => s.id !== id));
      if (activeSceneId === id) setActiveSceneId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir cena');
    }
  }

  const orderedEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) => b.initiative - a.initiative || b.dexMod - a.dexMod || a.name.localeCompare(b.name)
      ),
    [entries]
  );

  const effectiveActiveTurnId = orderedEntries.some((item) => item.id === activeTurnId)
    ? activeTurnId
    : (orderedEntries[0]?.id ?? null);

  function handleNextTurn() {
    if (orderedEntries.length === 0) return;
    const currentIndex = orderedEntries.findIndex((item) => item.id === effectiveActiveTurnId);
    if (currentIndex === -1 || currentIndex === orderedEntries.length - 1) {
      setActiveTurnId(orderedEntries[0].id);
      setRoundNumber((r) => r + 1);
    } else {
      setActiveTurnId(orderedEntries[currentIndex + 1].id);
    }
  }

  function handleUploadMap(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mapObjectUrlRef.current) URL.revokeObjectURL(mapObjectUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    mapObjectUrlRef.current = nextUrl;
    setMapUrl(nextUrl);
  }

  function handleTokenImageFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setTokenDraftImg(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveNewToken(e: FormEvent) {
    e.preventDefault();
    const cleanName = tokenDraftName.trim();
    if (!cleanName) return;

    const created: SavedToken = {
      id: `tok-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      kind: tokenDraftKind,
      sizePx: Math.max(22, Math.min(84, tokenDraftSize)),
      imageUrl: tokenDraftImg.trim() || undefined,
    };

    setSavedTokens((prev) => [created, ...prev]);
    setSelectedTokenId(created.id);
    setTokenDraftName('');
    setTokenDraftImg('');
    setTool('select');
  }

  function spawnTokenAt(xPercent: number, yPercent: number, tokenOverride?: SavedToken | null) {
    const tok = tokenOverride ?? activeToken;
    dispatchMap({ type: 'PUSH_SNAPSHOT' });
    dispatchMap({
      type: 'SET_MARKERS',
      updater: (prev) => [
        ...prev,
        {
          id: `mk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: tok?.name || KIND_STYLES[tokenDraftKind].label,
          kind: tok?.kind || tokenDraftKind,
          xPercent,
          yPercent,
          sizePx: tok?.sizePx || tokenDraftSize,
          imageUrl: tok?.imageUrl,
        },
      ],
    });
  }

  function getRelativePercent(clientX: number, clientY: number) {
    const el = stageRef.current;
    if (!el) return { x: 50, y: 50 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)),
    };
  }

  function handleEraseAtPoint(pt: { x: number; y: number }) {
    const hitNote = notes.find(
      (n) => Math.abs(n.xPercent - pt.x) < 4 && Math.abs(n.yPercent - pt.y) < 3
    );
    if (hitNote) {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({ type: 'SET_NOTES', updater: (prev) => prev.filter((n) => n.id !== hitNote.id) });
      return;
    }

    const hitFog = fogZones.find(
      (f) =>
        pt.x >= f.xPercent &&
        pt.x <= f.xPercent + f.wPercent &&
        pt.y >= f.yPercent &&
        pt.y <= f.yPercent + f.hPercent
    );
    if (hitFog) {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({
        type: 'SET_FOG_ZONES',
        updater: (prev) => prev.filter((f) => f.id !== hitFog.id),
      });
      return;
    }

    const hitArea = areas.find(
      (a) =>
        pt.x >= a.xPercent &&
        pt.x <= a.xPercent + a.wPercent &&
        pt.y >= a.yPercent &&
        pt.y <= a.yPercent + a.hPercent
    );
    if (hitArea) {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({ type: 'SET_AREAS', updater: (prev) => prev.filter((a) => a.id !== hitArea.id) });
      return;
    }

    const hitStroke = strokes.find((s) =>
      s.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 2.5)
    );
    if (hitStroke) {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({
        type: 'SET_STROKES',
        updater: (prev) => prev.filter((s) => s.id !== hitStroke.id),
      });
    }
  }

  function handleStagePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (tool === 'hand') {
      panningRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = getRelativePercent(e.clientX, e.clientY);

    if (tool === 'erase') {
      handleEraseAtPoint(pt);
      return;
    }

    if (tool === 'select') {
      spawnTokenAt(pt.x, pt.y);
      return;
    }

    if (tool === 'area' || tool === 'fog') {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      const newId = `${tool}-${Date.now()}`;
      rectDragRef.current = { active: true, kind: tool, startX: pt.x, startY: pt.y, currentId: newId };
      if (tool === 'area') {
        dispatchMap({
          type: 'SET_AREAS',
          updater: (prev) => [
            ...prev,
            {
              id: newId,
              xPercent: pt.x,
              yPercent: pt.y,
              wPercent: 1,
              hPercent: 1,
              metersLabel: `${gridScaleMeters.toFixed(1)}m`,
            },
          ],
        });
      } else {
        dispatchMap({
          type: 'SET_FOG_ZONES',
          updater: (prev) => [
            ...prev,
            { id: newId, xPercent: pt.x, yPercent: pt.y, wPercent: 2, hPercent: 2 },
          ],
        });
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'ruler') {
      rulerRef.current = { active: true, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
      setRulerPreview({ active: true, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'draw') {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      const strokeId = `stroke-${Date.now()}`;
      drawingStrokeIdRef.current = strokeId;
      dispatchMap({
        type: 'SET_STROKES',
        updater: (prev) => [...prev, { id: strokeId, points: [pt] }],
      });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'text') {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({
        type: 'SET_NOTES',
        updater: (prev) => [
          ...prev,
          {
            id: `note-${Date.now()}`,
            xPercent: pt.x,
            yPercent: pt.y,
            text: draftNoteText.trim() || 'Nota',
          },
        ],
      });
    }
  }

  function handleStagePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (panningRef.current.active) {
      setPan({
        x: panningRef.current.origX + (e.clientX - panningRef.current.startX),
        y: panningRef.current.origY + (e.clientY - panningRef.current.startY),
      });
      return;
    }

    const pt = getRelativePercent(e.clientX, e.clientY);

    if (rectDragRef.current.active && rectDragRef.current.currentId) {
      const sx = rectDragRef.current.startX;
      const sy = rectDragRef.current.startY;
      const wPercent = Math.max(2, Math.abs(pt.x - sx));
      const hPercent = Math.max(2, Math.abs(pt.y - sy));
      const nextX = Math.min(sx, pt.x);
      const nextY = Math.min(sy, pt.y);

      if (rectDragRef.current.kind === 'area') {
        const metersLabel = calcAreaLabel(
          wPercent,
          hPercent,
          mapWidthPx,
          mapHeightPx,
          gridCellPx,
          gridScaleMeters
        );

        dispatchMap({
          type: 'SET_AREAS',
          updater: (prev) =>
            prev.map((a) =>
              a.id === rectDragRef.current.currentId
                ? { ...a, xPercent: nextX, yPercent: nextY, wPercent, hPercent, metersLabel }
                : a
            ),
        });
      } else {
        dispatchMap({
          type: 'SET_FOG_ZONES',
          updater: (prev) =>
            prev.map((f) =>
              f.id === rectDragRef.current.currentId
                ? { ...f, xPercent: nextX, yPercent: nextY, wPercent, hPercent }
                : f
            ),
        });
      }
      return;
    }

    if (rulerRef.current.active) {
      rulerRef.current.x2 = pt.x;
      rulerRef.current.y2 = pt.y;
      setRulerPreview({ ...rulerRef.current });
      return;
    }

    if (drawingStrokeIdRef.current) {
      const activeId = drawingStrokeIdRef.current;
      dispatchMap({
        type: 'SET_STROKES',
        updater: (prev) =>
          prev.map((s) => (s.id === activeId ? { ...s, points: [...s.points, pt] } : s)),
      });
    }
  }

  function handleStagePointerUp() {
    panningRef.current.active = false;
    rectDragRef.current.active = false;
    rectDragRef.current.currentId = null;
    drawingStrokeIdRef.current = null;
    if (rulerRef.current.active) {
      rulerRef.current.active = false;
      setRulerPreview(null);
    }
  }

  function handleMarkerPointerDown(e: PointerEvent<HTMLButtonElement>, id: string) {
    e.stopPropagation();
    if (tool === 'erase') {
      dispatchMap({ type: 'PUSH_SNAPSHOT' });
      dispatchMap({ type: 'SET_MARKERS', updater: (prev) => prev.filter((m) => m.id !== id) });
      return;
    }
    dispatchMap({ type: 'PUSH_SNAPSHOT' });
    draggingMarkerIdRef.current = id;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleMarkerPointerMove(e: PointerEvent<HTMLButtonElement>, id: string) {
    if (draggingMarkerIdRef.current !== id) return;
    const pt = getRelativePercent(e.clientX, e.clientY);
    dispatchMap({
      type: 'SET_MARKERS',
      updater: (prev) =>
        prev.map((m) => (m.id === id ? { ...m, xPercent: pt.x, yPercent: pt.y } : m)),
    });
  }

  async function handleAdjustHp(char: ShieldPlayerCharacter, delta: number) {
    const nextPv = Math.max(0, Math.min(char.pv_max, char.pv_atual + delta));
    if (nextPv === char.pv_atual) return;

    try {
      setUpdatingHpId(char.id);
      setError(null);
      await apiFetch<ShieldPlayerCharacter>(`/characters/${char.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ pv_atual: nextPv }),
      });
      setCharacters((prev) =>
        prev.map((item) => (item.id === char.id ? { ...item, pv_atual: nextPv } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar PV');
    } finally {
      setUpdatingHpId(null);
    }
  }

  function handleAddEnemy(e: FormEvent) {
    e.preventDefault();
    const trimmed = enemyName.trim();
    if (!trimmed) return;
    setEntries((prev) => [
      ...prev,
      {
        id: `enemy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        subtitle: `Inimigo · DES ${enemyDexMod >= 0 ? `+${enemyDexMod}` : enemyDexMod}`,
        kind: 'enemy',
        dexMod: enemyDexMod,
        initiative: enemyInitValue,
      },
    ]);
    setEnemyName('');
  }

  const rulerMeters = useMemo(() => {
    if (!rulerPreview) return '0.0m';
    const meters = calcDistanceMeters(
      rulerPreview.x1,
      rulerPreview.y1,
      rulerPreview.x2,
      rulerPreview.y2,
      mapWidthPx,
      mapHeightPx,
      gridCellPx,
      gridScaleMeters
    );
    return `${meters.toFixed(1)}m`;
  }, [rulerPreview, mapWidthPx, mapHeightPx, gridCellPx, gridScaleMeters]);

  if (!isFullScreen) {
    return (
      <div className="w-full max-w-4xl space-y-5">
        <div className="grimoire-panel rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Crown className="h-3 w-3" />
              Modo Tático
            </div>
            <h2 className="font-display text-xl font-bold text-amber-300">
              Mapa Tático em Tela Cheia
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-xl leading-relaxed">
              Gerencie múltiplas cenas, névoa de guerra por sala, borracha individual, tokens do
              Bestiário, régua em metros, vida dos jogadores e iniciativa.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-zinc-300">
              {[
                'Múltiplas cenas',
                'Névoa parcial',
                'Borracha individual',
                'Monstros do Bestiário',
                'Régua escalável',
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-zinc-700/60 bg-zinc-950/75 px-2.5 py-1"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onEnterFullScreen}
            className="arcane-btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold"
          >
            <Maximize2 className="h-4 w-4" />
            Ir para o Mapa
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex h-screen w-screen items-center justify-center overflow-hidden bg-[#141926]">
      <MasterShieldStage
        stageRef={stageRef}
        tool={tool}
        mapUrl={mapUrl}
        mapWidthPx={mapWidthPx}
        mapHeightPx={mapHeightPx}
        zoom={zoom}
        pan={pan}
        showGrid={showGrid}
        gridCellPx={gridCellPx}
        fogEnabled={fogEnabled}
        areas={areas}
        fogZones={fogZones}
        strokes={strokes}
        markers={markers}
        notes={notes}
        rulerPreview={rulerPreview}
        rulerMeters={rulerMeters}
        onStagePointerDown={handleStagePointerDown}
        onStagePointerMove={handleStagePointerMove}
        onStagePointerUp={handleStagePointerUp}
        onMarkerPointerDown={handleMarkerPointerDown}
        onMarkerPointerMove={handleMarkerPointerMove}
        onMarkerPointerUp={() => {
          draggingMarkerIdRef.current = null;
        }}
      />

      {!drawerOpen && (
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          title="Abrir menu lateral"
          className="fixed left-3 top-3 z-50 inline-flex items-center gap-2 rounded-xl border border-zinc-700/70 bg-[#1a1f2e]/95 px-3 py-2 text-xs font-bold text-zinc-100 shadow-xl hover:border-amber-400 hover:text-amber-300"
        >
          <Menu className="h-4 w-4 text-amber-400" />
          <span>Menu</span>
          {queuedMonsters.length > 0 && (
            <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
              +{queuedMonsters.length}
            </span>
          )}
        </button>
      )}

      {drawerOpen && (
        <aside className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[90vw] flex-col border-r border-zinc-700/75 bg-[#151a26]/98 text-zinc-100 shadow-2xl">
          <div className="flex items-center justify-between border-b border-zinc-700/70 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Crown className="h-4 w-4" />
              <span>Menu do Mapa</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExitFullScreen}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/70 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-400 hover:text-amber-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                title="Fechar menu lateral"
                className="rounded-lg border border-zinc-700/70 bg-zinc-900 p-1.5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1 border-b border-zinc-700/70 bg-zinc-950/50 p-2 text-[10px] font-semibold">
            {(
              [
                ['tools', 'Ferram.'],
                ['tokens', 'Tokens'],
                ['map', 'Mapa'],
                ['players', 'Vida'],
                ['initiative', 'Inic.'],
              ] as [DrawerSection, string][]
            ).map(([sec, label]) => (
              <button
                key={sec}
                type="button"
                onClick={() => setDrawerSection(sec)}
                className={`rounded-lg py-1.5 text-center transition ${
                  drawerSection === sec
                    ? 'bg-amber-600/85 text-zinc-50'
                    : 'bg-zinc-900/70 text-zinc-300 hover:text-amber-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {error && (
              <div className="rounded-lg border border-red-500/45 bg-red-950/50 p-2.5 text-[11px] text-red-200">
                {error}
              </div>
            )}

            {queuedMonsters.length > 0 && (
              <button
                type="button"
                onClick={handleImportQueuedMonsters}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/50 bg-red-500/15 py-2 font-bold text-red-200 hover:bg-red-500/25"
              >
                <Skull className="h-4 w-4" />
                Importar {queuedMonsters.length} monstro(s) do Bestiário
              </button>
            )}

            {drawerSection === 'tools' && (
              <ToolsDrawerTab
                tool={tool}
                onSelectTool={setTool}
                draftNoteText={draftNoteText}
                onChangeNoteText={setDraftNoteText}
                fogEnabled={fogEnabled}
                onToggleFog={() => setFogEnabled((f) => !f)}
                showGrid={showGrid}
                onToggleGrid={() => setShowGrid((g) => !g)}
                canUndo={mapState.past.length > 0}
                canRedo={mapState.future.length > 0}
                onUndo={() => dispatchMap({ type: 'UNDO' })}
                onRedo={() => dispatchMap({ type: 'REDO' })}
                onClearAll={() => dispatchMap({ type: 'CLEAR_ALL' })}
              />
            )}

            {drawerSection === 'tokens' && (
              <TokensDrawerTab
                savedTokens={savedTokens}
                activeToken={activeToken}
                tokenDraftName={tokenDraftName}
                tokenDraftKind={tokenDraftKind}
                tokenDraftSize={tokenDraftSize}
                tokenDraftImg={tokenDraftImg}
                onChangeName={setTokenDraftName}
                onChangeKind={setTokenDraftKind}
                onChangeSize={setTokenDraftSize}
                onChangeImg={setTokenDraftImg}
                onImageFile={handleTokenImageFile}
                onSaveNewToken={handleSaveNewToken}
                onSelectToken={(id) => {
                  setSelectedTokenId(id);
                  setTool('select');
                }}
                onSpawnTokenCenter={(tok) => spawnTokenAt(50, 50, tok)}
                onDeleteSavedToken={(id) => {
                  setSavedTokens((prev) => {
                    const next = prev.filter((t) => t.id !== id);
                    if (selectedTokenId === id) setSelectedTokenId(next[0]?.id ?? '');
                    return next;
                  });
                }}
              />
            )}

            {drawerSection === 'map' && (
              <MapScenesDrawerTab
                activeCampaignId={activeCampaignId}
                scenes={scenes}
                activeSceneId={activeSceneId}
                newSceneName={newSceneName}
                savingScene={savingScene}
                mapUrl={mapUrl}
                mapWidthPx={mapWidthPx}
                mapHeightPx={mapHeightPx}
                zoom={zoom}
                gridCellPx={gridCellPx}
                gridScaleMeters={gridScaleMeters}
                onChangeNewSceneName={setNewSceneName}
                onSaveScene={(e) => {
                  void handleSaveScene(e);
                }}
                onApplyScene={applySceneState}
                onDeleteScene={(id) => {
                  void handleDeleteScene(id);
                }}
                onUploadMap={handleUploadMap}
                onChangeMapUrl={setMapUrl}
                onChangeWidth={setMapWidthPx}
                onChangeHeight={setMapHeightPx}
                onChangeZoom={setZoom}
                onChangeGridCell={setGridCellPx}
                onChangeScaleMeters={setGridScaleMeters}
                onResetView={() => {
                  setMapWidthPx(760);
                  setMapHeightPx(520);
                  setZoom(100);
                  setPan({ x: 0, y: 0 });
                }}
              />
            )}

            {drawerSection === 'players' && (
              <PlayersHpDrawerTab
                characters={characters}
                loadingChars={loadingChars}
                updatingHpId={updatingHpId}
                onRefresh={() => {
                  void handleRefreshCharacters();
                }}
                onAdjustHp={(ch, delta) => {
                  void handleAdjustHp(ch, delta);
                }}
              />
            )}

            {drawerSection === 'initiative' && (
              <InitiativeDrawerTab
                roundNumber={roundNumber}
                orderedEntries={orderedEntries}
                effectiveActiveTurnId={effectiveActiveTurnId}
                enemyName={enemyName}
                enemyInitValue={enemyInitValue}
                enemyDexMod={enemyDexMod}
                onChangeEnemyName={setEnemyName}
                onChangeEnemyInit={setEnemyInitValue}
                onChangeEnemyDexMod={setEnemyDexMod}
                onAddEnemy={handleAddEnemy}
                onRollAll={() => {
                  setRoundNumber(1);
                  setEntries((prev) => {
                    const updated = prev.map((item) => ({
                      ...item,
                      initiative: rollD20WithMod(item.dexMod),
                    }));
                    const first = [...updated].sort(
                      (a, b) => b.initiative - a.initiative || b.dexMod - a.dexMod
                    )[0];
                    if (first) setActiveTurnId(first.id);
                    return updated;
                  });
                }}
                onNextTurn={handleNextTurn}
                onSelectTurn={setActiveTurnId}
                onSetInitiative={(id, value) =>
                  setEntries((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, initiative: value } : item))
                  )
                }
                onRollEntry={(id) =>
                  setEntries((prev) =>
                    prev.map((item) =>
                      item.id === id ? { ...item, initiative: rollD20WithMod(item.dexMod) } : item
                    )
                  )
                }
                onRemoveEnemy={(id) =>
                  setEntries((prev) => prev.filter((item) => item.id !== id))
                }
                onClearEnemies={() =>
                  setEntries((prev) => prev.filter((item) => item.kind !== 'enemy'))
                }
              />
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
