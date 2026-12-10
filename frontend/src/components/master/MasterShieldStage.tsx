import type { PointerEvent, RefObject } from 'react';
import { ImagePlus } from 'lucide-react';
import {
  KIND_STYLES,
  type AreaZone,
  type DrawStroke,
  type FogZone,
  type MapMarker,
  type MapNote,
  type ToolMode,
} from '../../utils/masterShieldState';

interface MasterShieldStageProps {
  stageRef: RefObject<HTMLDivElement | null>;
  tool: ToolMode;
  mapUrl: string;
  mapWidthPx: number;
  mapHeightPx: number;
  zoom: number;
  pan: { x: number; y: number };
  showGrid: boolean;
  gridCellPx: number;
  fogEnabled: boolean;
  areas: AreaZone[];
  fogZones: FogZone[];
  strokes: DrawStroke[];
  markers: MapMarker[];
  notes: MapNote[];
  rulerPreview: { active: boolean; x1: number; y1: number; x2: number; y2: number } | null;
  rulerMeters: string;
  onStagePointerDown: (e: PointerEvent<HTMLDivElement>) => void;
  onStagePointerMove: (e: PointerEvent<HTMLDivElement>) => void;
  onStagePointerUp: () => void;
  onMarkerPointerDown: (e: PointerEvent<HTMLButtonElement>, id: string) => void;
  onMarkerPointerMove: (e: PointerEvent<HTMLButtonElement>, id: string) => void;
  onMarkerPointerUp: () => void;
}

export function MasterShieldStage({
  stageRef,
  tool,
  mapUrl,
  mapWidthPx,
  mapHeightPx,
  zoom,
  pan,
  showGrid,
  gridCellPx,
  fogEnabled,
  areas,
  fogZones,
  strokes,
  markers,
  notes,
  rulerPreview,
  rulerMeters,
  onStagePointerDown,
  onStagePointerMove,
  onStagePointerUp,
  onMarkerPointerDown,
  onMarkerPointerMove,
  onMarkerPointerUp,
}: MasterShieldStageProps) {
  const scaledCellPx = gridCellPx * (zoom / 100);
  const gridOffsetX = pan.x - (mapWidthPx * zoom) / 200;
  const gridOffsetY = pan.y - (mapHeightPx * zoom) / 200;
  const eraseMode = tool === 'erase';

  return (
    <>
      {showGrid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
            backgroundSize: `${scaledCellPx}px ${scaledCellPx}px`,
            backgroundPosition: `calc(50% + ${gridOffsetX}px) calc(50% + ${gridOffsetY}px)`,
          }}
        />
      )}

      <div
        ref={stageRef}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        style={{
          width: `${mapWidthPx}px`,
          height: `${mapHeightPx}px`,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100})`,
          transformOrigin: 'center center',
        }}
        className={`relative z-10 flex shrink-0 items-center justify-center select-none ${
          tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
      >
        {mapUrl ? (
          <img
            src={mapUrl}
            alt="Mapa da campanha"
            draggable={false}
            className="h-full w-full rounded-md border border-zinc-700/60 object-contain shadow-xl"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg border border-zinc-700/60 bg-zinc-950/75 p-6 text-center">
            <ImagePlus className="h-7 w-7 text-amber-400" />
            <p className="text-sm font-bold text-zinc-100">Mapa em Tela Cheia</p>
            <p className="text-xs text-zinc-400 max-w-xs">
              Abra o menu no canto superior esquerdo para carregar cenas, névoa, tokens, vida e
              iniciativa. Ctrl+Z desfaz ações.
            </p>
          </div>
        )}

        {areas.map((area) => (
          <div
            key={area.id}
            style={{
              left: `${area.xPercent}%`,
              top: `${area.yPercent}%`,
              width: `${area.wPercent}%`,
              height: `${area.hPercent}%`,
            }}
            className={`pointer-events-none absolute border bg-red-500/30 ${
              eraseMode ? 'border-dashed border-red-300' : 'border-red-400/90'
            }`}
          >
            <span className="absolute -right-2 top-1/2 translate-x-full -translate-y-1/2 whitespace-nowrap rounded border border-zinc-700/80 bg-zinc-900/95 px-2 py-0.5 text-[11px] font-bold text-zinc-100 shadow">
              {area.metersLabel}
            </span>
          </div>
        ))}

        {/* Névoa parcial translúcida para o Mestre (abaixo dos tokens em z-30) */}
        {fogZones.map((fog) => (
          <div
            key={fog.id}
            style={{
              left: `${fog.xPercent}%`,
              top: `${fog.yPercent}%`,
              width: `${fog.wPercent}%`,
              height: `${fog.hPercent}%`,
            }}
            className={`pointer-events-none absolute z-20 border bg-zinc-950/65 backdrop-blur-[1px] ${
              eraseMode ? 'border-dashed border-red-400/80' : 'border-zinc-500/40'
            }`}
          />
        ))}

        {fogEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-zinc-950/45"
          />
        )}

        {strokes.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          >
            {strokes.map((st) => {
              if (st.points.length < 2) return null;
              const d = st.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
              return (
                <path
                  key={st.id}
                  d={d}
                  fill="none"
                  stroke={eraseMode ? '#f87171' : '#f59e0b'}
                  strokeWidth="0.45"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        )}

        {rulerPreview && rulerPreview.active && (
          <>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-30 h-full w-full"
            >
              <line
                x1={rulerPreview.x1}
                y1={rulerPreview.y1}
                x2={rulerPreview.x2}
                y2={rulerPreview.y2}
                stroke="#fbbf24"
                strokeWidth="0.45"
                strokeDasharray="1.2 1.2"
              />
            </svg>
            <div
              style={{ left: `${rulerPreview.x2}%`, top: `${rulerPreview.y2}%` }}
              className="pointer-events-none absolute z-30 -translate-y-1/2 translate-x-2 rounded border border-amber-400/70 bg-zinc-950/90 px-2 py-0.5 text-[11px] font-bold text-amber-300"
            >
              {rulerMeters}
            </div>
          </>
        )}

        {/* Tokens ficam em z-30 para o Mestre sempre vê-los e movê-los acima da névoa */}
        {markers.map((m) => (
          <button
            key={m.id}
            type="button"
            onPointerDown={(e) => onMarkerPointerDown(e, m.id)}
            onPointerMove={(e) => onMarkerPointerMove(e, m.id)}
            onPointerUp={onMarkerPointerUp}
            style={{
              left: `${m.xPercent}%`,
              top: `${m.yPercent}%`,
              width: `${m.sizePx}px`,
              height: `${m.sizePx}px`,
              transform: 'translate(-50%, -50%)',
            }}
            title={eraseMode ? `Remover ${m.label}` : `${m.label} — arraste para mover`}
            className={`absolute z-30 overflow-hidden flex items-center justify-center rounded-full border-2 text-[10px] font-extrabold shadow-md touch-none ${KIND_STYLES[m.kind].dot} ${
              eraseMode ? 'ring-2 ring-red-400/85 hover:scale-105' : ''
            }`}
          >
            {m.imageUrl ? (
              <img src={m.imageUrl} alt={m.label} draggable={false} className="h-full w-full object-cover" />
            ) : (
              m.label.slice(0, 2).toUpperCase()
            )}
          </button>
        ))}

        {notes.map((n) => (
          <div
            key={n.id}
            style={{
              left: `${n.xPercent}%`,
              top: `${n.yPercent}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-none absolute z-30 rounded border bg-zinc-950/90 px-2 py-0.5 text-[11px] font-semibold text-zinc-100 ${
              eraseMode ? 'border-red-400/80 text-red-200' : 'border-zinc-700/75'
            }`}
          >
            {n.text}
          </div>
        ))}
      </div>
    </>
  );
}
