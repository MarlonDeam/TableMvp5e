import type { ChangeEvent, FormEvent } from 'react';
import { Box, Plus, Save, Trash2 } from 'lucide-react';
import { KIND_STYLES, type MapObjectKind, type SavedToken } from '../../utils/masterShieldState';

interface TokensDrawerTabProps {
  savedTokens: SavedToken[];
  activeToken: SavedToken | null;
  tokenDraftName: string;
  tokenDraftKind: MapObjectKind;
  tokenDraftSize: number;
  tokenDraftImg: string;
  onChangeName: (v: string) => void;
  onChangeKind: (v: MapObjectKind) => void;
  onChangeSize: (v: number) => void;
  onChangeImg: (v: string) => void;
  onImageFile: (e: ChangeEvent<HTMLInputElement>) => void;
  onSaveNewToken: (e: FormEvent) => void;
  onSelectToken: (id: string) => void;
  onSpawnTokenCenter: (tok: SavedToken) => void;
  onDeleteSavedToken: (id: string) => void;
}

export function TokensDrawerTab({
  savedTokens,
  activeToken,
  tokenDraftName,
  tokenDraftKind,
  tokenDraftSize,
  tokenDraftImg,
  onChangeName,
  onChangeKind,
  onChangeSize,
  onChangeImg,
  onImageFile,
  onSaveNewToken,
  onSelectToken,
  onSpawnTokenCenter,
  onDeleteSavedToken,
}: TokensDrawerTabProps) {
  return (
    <div className="space-y-4">
      <form
        onSubmit={onSaveNewToken}
        className="space-y-2 rounded-lg border border-zinc-700/60 bg-zinc-950/60 p-3"
      >
        <div className="flex items-center gap-1.5 font-bold text-amber-300">
          <Box className="h-3.5 w-3.5" />
          <span>Adicionar &amp; Salvar Token</span>
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={tokenDraftName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Nome do token..."
            className="min-w-0 flex-1 rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-zinc-100"
          />
          <select
            value={tokenDraftKind}
            onChange={(e) => onChangeKind(e.target.value as MapObjectKind)}
            className="rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-zinc-100"
          >
            <option value="enemy">Inimigo</option>
            <option value="object">Objeto</option>
            <option value="loot">Tesouro</option>
            <option value="hazard">Perigo</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="cursor-pointer rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-[11px] hover:border-amber-400">
            Imagem
            <input type="file" accept="image/*" onChange={onImageFile} className="hidden" />
          </label>
          <input
            type="text"
            value={tokenDraftImg}
            onChange={(e) => onChangeImg(e.target.value)}
            placeholder="URL da imagem (opcional)"
            className="min-w-0 flex-1 rounded border border-zinc-700/60 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-400">Tamanho: {tokenDraftSize}px</span>
          <input
            type="range"
            min={22}
            max={80}
            value={tokenDraftSize}
            onChange={(e) => onChangeSize(Number(e.target.value))}
            className="w-24 accent-amber-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-600/85 px-2.5 py-1 text-[11px] font-semibold text-zinc-50"
          >
            <Save className="h-3 w-3" />
            Salvar
          </button>
        </div>
      </form>

      <div className="space-y-1.5">
        <span className="text-[11px] text-zinc-400">
          Clique para selecionar e posicionar no mapa:
        </span>
        {savedTokens.map((tok) => {
          const selected = activeToken?.id === tok.id;
          return (
            <div
              key={tok.id}
              onClick={() => onSelectToken(tok.id)}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                selected
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-zinc-700/50 bg-zinc-950/60 hover:border-zinc-500'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border text-[10px] font-bold ${KIND_STYLES[tok.kind].dot}`}
                >
                  {tok.imageUrl ? (
                    <img src={tok.imageUrl} alt={tok.name} className="h-full w-full object-cover" />
                  ) : (
                    tok.name.slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="truncate font-semibold text-zinc-100">{tok.name}</span>
              </div>

              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onSpawnTokenCenter(tok)}
                  title="Colocar no mapa"
                  className="rounded border border-zinc-700/60 bg-zinc-900 p-1 text-amber-300 hover:border-amber-400"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSavedToken(tok.id)}
                  title="Excluir token salvo"
                  className="rounded border border-zinc-700/60 bg-zinc-900 p-1 text-zinc-400 hover:border-red-500/60 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
