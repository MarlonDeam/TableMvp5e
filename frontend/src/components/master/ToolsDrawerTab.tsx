import {
  CloudFog,
  Eraser,
  Eye,
  EyeOff,
  Grid,
  Hand,
  MousePointer,
  PenTool,
  Redo2,
  Ruler,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import type { ToolMode } from '../../utils/masterShieldState';

interface ToolsDrawerTabProps {
  tool: ToolMode;
  onSelectTool: (tool: ToolMode) => void;
  draftNoteText: string;
  onChangeNoteText: (text: string) => void;
  fogEnabled: boolean;
  onToggleFog: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
}

const TOOL_BUTTONS: [ToolMode, string, typeof Hand][] = [
  ['hand', 'Mover Mapa', Hand],
  ['select', 'Colocar Token', MousePointer],
  ['area', 'Área Tática', Square],
  ['fog', 'Névoa Parcial', CloudFog],
  ['ruler', 'Régua', Ruler],
  ['draw', 'Desenhar', PenTool],
  ['text', 'Nota Texto', Type],
  ['erase', 'Borracha', Eraser],
];

export function ToolsDrawerTab({
  tool,
  onSelectTool,
  draftNoteText,
  onChangeNoteText,
  fogEnabled,
  onToggleFog,
  showGrid,
  onToggleGrid,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearAll,
}: ToolsDrawerTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {TOOL_BUTTONS.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTool(id)}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 font-semibold ${
              tool === id
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-zinc-700/60 bg-zinc-900/70 text-zinc-200 hover:border-amber-400/50'
            }`}
          >
            <Icon className="h-3.5 w-3.5 text-amber-400" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tool === 'erase' && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200">
          Clique em qualquer token, névoa, área, nota ou traço para removê-lo individualmente.
        </p>
      )}

      {tool === 'text' && (
        <div className="space-y-1">
          <span className="text-[11px] text-zinc-400">Texto da nota:</span>
          <input
            type="text"
            value={draftNoteText}
            onChange={(e) => onChangeNoteText(e.target.value)}
            className="w-full rounded-lg border border-zinc-700/60 bg-zinc-950/80 px-2.5 py-1.5 text-zinc-100"
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onToggleFog}
          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-semibold ${
            fogEnabled
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : 'border-zinc-700/60 bg-zinc-900/70 text-zinc-200'
          }`}
        >
          {fogEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>Névoa Geral</span>
        </button>

        <button
          type="button"
          onClick={onToggleGrid}
          className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-semibold ${
            showGrid
              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
              : 'border-zinc-700/60 bg-zinc-900/70 text-zinc-200'
          }`}
        >
          <Grid className="h-3.5 w-3.5" />
          <span>Grade</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700/60 bg-zinc-900/70 py-2 font-semibold text-zinc-200 disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span>Ctrl+Z</span>
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700/60 bg-zinc-900/70 py-2 font-semibold text-zinc-200 disabled:opacity-35"
        >
          <Redo2 className="h-3.5 w-3.5" />
          <span>Refazer</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onClearAll}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-red-950/40 py-2 font-semibold text-red-200 hover:border-red-400"
      >
        <Eraser className="h-3.5 w-3.5" />
        <span>Limpar Elementos do Mapa</span>
      </button>
    </div>
  );
}
