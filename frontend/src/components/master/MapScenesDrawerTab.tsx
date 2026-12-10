import type { ChangeEvent, FormEvent } from 'react';
import { FolderPlus, ImagePlus, Trash2 } from 'lucide-react';
import type { InitiativeEntry, MapSnapshot } from '../../utils/masterShieldState';

export interface MapSceneRecord {
  id: string;
  campanha_id: string;
  nome: string;
  mapa_url: string | null;
  estado: {
    snapshot?: MapSnapshot;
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
  };
}

interface MapScenesDrawerTabProps {
  activeCampaignId: string;
  scenes: MapSceneRecord[];
  activeSceneId: string;
  newSceneName: string;
  savingScene: boolean;
  mapUrl: string;
  mapWidthPx: number;
  mapHeightPx: number;
  zoom: number;
  gridCellPx: number;
  gridScaleMeters: number;
  onChangeNewSceneName: (v: string) => void;
  onSaveScene: (e: FormEvent) => void;
  onApplyScene: (sc: MapSceneRecord) => void;
  onDeleteScene: (id: string) => void;
  onUploadMap: (e: ChangeEvent<HTMLInputElement>) => void;
  onChangeMapUrl: (v: string) => void;
  onChangeWidth: (v: number) => void;
  onChangeHeight: (v: number) => void;
  onChangeZoom: (v: number) => void;
  onChangeGridCell: (v: number) => void;
  onChangeScaleMeters: (v: number) => void;
  onResetView: () => void;
}

export function MapScenesDrawerTab({
  activeCampaignId,
  scenes,
  activeSceneId,
  newSceneName,
  savingScene,
  mapUrl,
  mapWidthPx,
  mapHeightPx,
  zoom,
  gridCellPx,
  gridScaleMeters,
  onChangeNewSceneName,
  onSaveScene,
  onApplyScene,
  onDeleteScene,
  onUploadMap,
  onChangeMapUrl,
  onChangeWidth,
  onChangeHeight,
  onChangeZoom,
  onChangeGridCell,
  onChangeScaleMeters,
  onResetView,
}: MapScenesDrawerTabProps) {
  return (
    <div className="space-y-3">
      {activeCampaignId && (
        <form
          onSubmit={onSaveScene}
          className="space-y-2 rounded-lg border border-zinc-700/60 bg-zinc-950/60 p-2.5"
        >
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <FolderPlus className="h-3.5 w-3.5" />
            <span>Cenas da Campanha</span>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newSceneName}
              onChange={(e) => onChangeNewSceneName(e.target.value)}
              placeholder={
                activeSceneId ? 'Nova cena (ou deixe vazio p/ atualizar)' : 'Nome da cena...'
              }
              className="min-w-0 flex-1 rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100"
            />
            <button
              type="submit"
              disabled={savingScene}
              className="rounded border border-amber-400/50 bg-amber-600/85 px-2.5 py-1 text-[11px] font-semibold text-zinc-50 disabled:opacity-50"
            >
              {savingScene ? '...' : 'Salvar'}
            </button>
          </div>
          {scenes.length > 0 && (
            <div className="space-y-1 max-h-28 overflow-y-auto">
              {scenes.map((sc) => (
                <div
                  key={sc.id}
                  className={`flex items-center justify-between rounded border px-2 py-1 text-[11px] ${
                    sc.id === activeSceneId
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-700/50 bg-zinc-900/70 text-zinc-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onApplyScene(sc)}
                    className="flex-1 text-left truncate font-semibold"
                  >
                    {sc.nome}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScene(sc.id)}
                    className="text-zinc-500 hover:text-red-400 pl-1"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      )}

      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-600/85 py-2 font-semibold text-zinc-50">
        <ImagePlus className="h-4 w-4" />
        <span>Enviar Imagem do Mapa</span>
        <input type="file" accept="image/*" onChange={onUploadMap} className="hidden" />
      </label>

      <input
        type="text"
        value={mapUrl}
        onChange={(e) => onChangeMapUrl(e.target.value)}
        placeholder="Ou cole a URL do mapa..."
        className="w-full rounded-lg border border-zinc-700/60 bg-zinc-950/80 px-2.5 py-1.5 text-zinc-100"
      />

      <div className="flex items-center justify-between">
        <span className="text-zinc-400">Largura: {mapWidthPx}px</span>
        <input
          type="range"
          min={320}
          max={1500}
          step={20}
          value={mapWidthPx}
          onChange={(e) => onChangeWidth(Number(e.target.value))}
          className="w-28 accent-amber-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-zinc-400">Altura: {mapHeightPx}px</span>
        <input
          type="range"
          min={240}
          max={960}
          step={20}
          value={mapHeightPx}
          onChange={(e) => onChangeHeight(Number(e.target.value))}
          className="w-28 accent-amber-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-zinc-400">Zoom: {zoom}%</span>
        <input
          type="range"
          min={50}
          max={200}
          value={zoom}
          onChange={(e) => onChangeZoom(Number(e.target.value))}
          className="w-28 accent-amber-500"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-zinc-400">Grade: {gridCellPx}px</span>
        <input
          type="range"
          min={24}
          max={80}
          value={gridCellPx}
          onChange={(e) => onChangeGridCell(Number(e.target.value))}
          className="w-28 accent-amber-500"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-zinc-400">Escala:</span>
        <div className="flex gap-1">
          {[1.5, 3.0, 4.5, 6.0].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeScaleMeters(m)}
              className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                gridScaleMeters === m
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-zinc-700/60 bg-zinc-950/65 text-zinc-300'
              }`}
            >
              {m.toFixed(1)}m
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onResetView}
        className="w-full rounded-lg border border-zinc-700/60 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-amber-400"
      >
        Resetar Tamanho e Posição
      </button>
    </div>
  );
}
