export type MapObjectKind = 'object' | 'enemy' | 'hazard' | 'loot';
export type ToolMode = 'hand' | 'select' | 'draw' | 'area' | 'fog' | 'ruler' | 'text' | 'erase';
export type DrawerSection = 'tools' | 'tokens' | 'map' | 'players' | 'initiative';

export const KIND_STYLES: Record<MapObjectKind, { label: string; dot: string }> = {
  object: { label: 'Objeto', dot: 'border-amber-300 bg-amber-600/90 text-zinc-50' },
  enemy: { label: 'Inimigo', dot: 'border-red-300 bg-red-600/90 text-zinc-50' },
  hazard: { label: 'Perigo', dot: 'border-purple-300 bg-purple-600/90 text-zinc-50' },
  loot: { label: 'Tesouro', dot: 'border-emerald-300 bg-emerald-600/90 text-zinc-50' },
};

export interface SavedToken {
  id: string;
  name: string;
  kind: MapObjectKind;
  sizePx: number;
  imageUrl?: string;
}

export interface MapMarker {
  id: string;
  label: string;
  kind: MapObjectKind;
  xPercent: number;
  yPercent: number;
  sizePx: number;
  imageUrl?: string;
}

export interface AreaZone {
  id: string;
  xPercent: number;
  yPercent: number;
  wPercent: number;
  hPercent: number;
  metersLabel: string;
}

export interface FogZone {
  id: string;
  xPercent: number;
  yPercent: number;
  wPercent: number;
  hPercent: number;
}

export interface DrawStroke {
  id: string;
  points: { x: number; y: number }[];
}

export interface MapNote {
  id: string;
  xPercent: number;
  yPercent: number;
  text: string;
}

export interface InitiativeEntry {
  id: string;
  name: string;
  subtitle: string;
  kind: 'player' | 'enemy';
  dexMod: number;
  initiative: number;
}

export interface MapSnapshot {
  markers: MapMarker[];
  areas: AreaZone[];
  fogZones: FogZone[];
  strokes: DrawStroke[];
  notes: MapNote[];
}

export interface MapHistoryState {
  present: MapSnapshot;
  past: MapSnapshot[];
  future: MapSnapshot[];
}

export type MapHistoryAction =
  | { type: 'PUSH_SNAPSHOT' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'LOAD_SNAPSHOT'; snapshot: MapSnapshot }
  | { type: 'SET_MARKERS'; updater: (prev: MapMarker[]) => MapMarker[] }
  | { type: 'SET_AREAS'; updater: (prev: AreaZone[]) => AreaZone[] }
  | { type: 'SET_FOG_ZONES'; updater: (prev: FogZone[]) => FogZone[] }
  | { type: 'SET_STROKES'; updater: (prev: DrawStroke[]) => DrawStroke[] }
  | { type: 'SET_NOTES'; updater: (prev: MapNote[]) => MapNote[] }
  | { type: 'CLEAR_ALL' };

const MAX_HISTORY = 30;

function cloneSnapshot(snap: MapSnapshot): MapSnapshot {
  return {
    markers: snap.markers.map((m) => ({ ...m })),
    areas: snap.areas.map((a) => ({ ...a })),
    fogZones: (snap.fogZones ?? []).map((f) => ({ ...f })),
    strokes: snap.strokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
    notes: snap.notes.map((n) => ({ ...n })),
  };
}

export function mapHistoryReducer(
  state: MapHistoryState,
  action: MapHistoryAction
): MapHistoryState {
  switch (action.type) {
    case 'PUSH_SNAPSHOT':
      return {
        present: state.present,
        past: [...state.past.slice(-(MAX_HISTORY - 1)), cloneSnapshot(state.present)],
        future: [],
      };
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        present: previous,
        past: state.past.slice(0, -1),
        future: [...state.future, cloneSnapshot(state.present)],
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[state.future.length - 1];
      return {
        present: next,
        past: [...state.past, cloneSnapshot(state.present)],
        future: state.future.slice(0, -1),
      };
    }
    case 'LOAD_SNAPSHOT':
      return {
        present: cloneSnapshot(action.snapshot),
        past: [],
        future: [],
      };
    case 'SET_MARKERS':
      return {
        ...state,
        present: { ...state.present, markers: action.updater(state.present.markers) },
      };
    case 'SET_AREAS':
      return {
        ...state,
        present: { ...state.present, areas: action.updater(state.present.areas) },
      };
    case 'SET_FOG_ZONES':
      return {
        ...state,
        present: { ...state.present, fogZones: action.updater(state.present.fogZones ?? []) },
      };
    case 'SET_STROKES':
      return {
        ...state,
        present: { ...state.present, strokes: action.updater(state.present.strokes) },
      };
    case 'SET_NOTES':
      return {
        ...state,
        present: { ...state.present, notes: action.updater(state.present.notes) },
      };
    case 'CLEAR_ALL':
      return {
        present: { markers: [], areas: [], fogZones: [], strokes: [], notes: [] },
        past: [...state.past.slice(-(MAX_HISTORY - 1)), cloneSnapshot(state.present)],
        future: [],
      };
  }
}

export function calcDistanceMeters(
  x1Pct: number,
  y1Pct: number,
  x2Pct: number,
  y2Pct: number,
  mapWidthPx: number,
  mapHeightPx: number,
  gridCellPx: number,
  gridScaleMeters: number
): number {
  const dxPx = ((x2Pct - x1Pct) / 100) * mapWidthPx;
  const dyPx = ((y2Pct - y1Pct) / 100) * mapHeightPx;
  const distPx = Math.hypot(dxPx, dyPx);
  return (distPx / Math.max(1, gridCellPx)) * gridScaleMeters;
}

export function calcAreaLabel(
  wPercent: number,
  hPercent: number,
  mapWidthPx: number,
  mapHeightPx: number,
  gridCellPx: number,
  gridScaleMeters: number
): string {
  const safeCell = Math.max(1, gridCellPx);
  const wMeters = (((wPercent / 100) * mapWidthPx) / safeCell) * gridScaleMeters;
  const hMeters = (((hPercent / 100) * mapHeightPx) / safeCell) * gridScaleMeters;
  return `${wMeters.toFixed(1)}m × ${hMeters.toFixed(1)}m`;
}
