import { Coffee, Dices, Moon, Sparkles, Trash2 } from 'lucide-react';
import {
  ABILITIES,
  CONDITIONS_5E,
  SKILLS,
  type AbilityKey,
  type CampaignOption,
  type RollBannerData,
  type RollMode,
  type SheetDraft,
} from '../types/character';
import {
  CLASS_PRESETS,
  calcMod,
  calcProf,
  extractDamageExpr,
  fmtMod,
  parseBonusNum,
} from '../utils/characterSheet';
import { RollBanner } from './RollBanner';
import { SheetBioTab } from './sheet/SheetBioTab';
import { SheetSpellsTab } from './sheet/SheetSpellsTab';
import { SHEET_INPUT_CLS, SHEET_LABEL_CLS, SHEET_SUBPANEL_CLS } from './sheet/sheetStyles';

interface CharacterSheetTabsProps {
  current: SheetDraft;
  campaigns: CampaignOption[];
  sheetTab: 'ficha' | 'bio' | 'magias';
  onChangeTab: (tab: 'ficha' | 'bio' | 'magias') => void;
  updateFn: (updater: (prev: SheetDraft) => SheetDraft) => void;
  onInstantBlurSave?: (nextDraft: SheetDraft) => void;
  onRoll: (label: string, expr: string, modExtra?: number) => void;
  rollMode?: RollMode;
  onChangeRollMode?: (mode: RollMode) => void;
  onApplyClassPreset?: () => void;
  onRest?: (type: 'short' | 'long') => void;
  resting?: boolean;
  rollingAction: boolean;
  savingLive: boolean;
  liveStatus: string | null;
  showLiveStatus: boolean;
  lastRoll: RollBannerData | null;
  rollAnimKey: number;
}

const INPUT_CLS = SHEET_INPUT_CLS;
const LABEL_CLS = SHEET_LABEL_CLS;
const SUBPANEL_CLS = SHEET_SUBPANEL_CLS;

export function CharacterSheetTabs({
  current,
  campaigns,
  sheetTab,
  onChangeTab,
  updateFn,
  onInstantBlurSave,
  onRoll,
  rollMode = 'normal',
  onChangeRollMode,
  onApplyClassPreset,
  onRest,
  resting = false,
  rollingAction,
  savingLive,
  liveStatus,
  showLiveStatus,
  lastRoll,
  rollAnimKey,
}: CharacterSheetTabsProps) {
  const profBonus = calcProf(current.nivel);
  const modDestreza = calcMod(current.scores.destreza);
  const modSabedoria = calcMod(current.scores.sabedoria);
  const sabedoriaPassivaPreview =
    10 + modSabedoria + (current.profSkills.includes('percepcao') ? profBonus : 0);
  const hasClassPreset = Boolean(CLASS_PRESETS[current.classe.trim()]);

  function toggleInList(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-700/50 pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['ficha', 'Ficha Principal'],
              ['bio', 'História e Aparência'],
              ['magias', 'Conjuração'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeTab(key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-wide transition ${
                sheetTab === key ? 'arcane-btn-primary' : 'arcane-btn-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onChangeRollMode && (
            <div className="inline-flex rounded-xl border border-zinc-700/60 bg-zinc-950/75 p-0.5 text-[11px]">
              {(
                [
                  ['desvantagem', 'Desvant.'],
                  ['normal', 'Normal'],
                  ['vantagem', 'Vantagem'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeRollMode(m)}
                  className={`rounded-lg px-2 py-1 font-semibold transition ${
                    rollMode === m
                      ? m === 'vantagem'
                        ? 'bg-emerald-600/80 text-zinc-50'
                        : m === 'desvantagem'
                          ? 'bg-red-600/80 text-zinc-50'
                          : 'bg-amber-600/85 text-zinc-50'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {onRest && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={resting}
                onClick={() => onRest('short')}
                title="Descanso Curto (gasta Dados de Vida)"
                className="arcane-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50"
              >
                <Coffee className="h-3 w-3 text-amber-400" />
                Curto
              </button>
              <button
                type="button"
                disabled={resting}
                onClick={() => onRest('long')}
                title="Descanso Longo (restaura PV, slots e reduz exaustão)"
                className="arcane-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50"
              >
                <Moon className="h-3 w-3 text-amber-400" />
                Longo
              </button>
            </div>
          )}

          {savingLive && <span className="text-xs text-amber-400">Sincronizando...</span>}
          {!savingLive && liveStatus && showLiveStatus && (
            <span className="text-xs text-emerald-400">{liveStatus}</span>
          )}
        </div>
      </div>

      {lastRoll && <RollBanner roll={lastRoll} animKey={rollAnimKey} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className={LABEL_CLS}>Campanha</label>
          <select
            value={current.campanha_id}
            onChange={(e) => updateFn((p) => ({ ...p, campanha_id: e.target.value }))}
            className={INPUT_CLS}
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL_CLS}>Nome do Personagem</label>
          <input
            type="text"
            required
            value={current.nome}
            onChange={(e) => updateFn((p) => ({ ...p, nome: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Ex: Thoren"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium tracking-wide text-zinc-300">
              Classe e Nível
            </label>
            {onApplyClassPreset && hasClassPreset && (
              <button
                type="button"
                onClick={onApplyClassPreset}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 hover:text-amber-300"
              >
                <Sparkles className="h-3 w-3" />
                Auto-preencher
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <input
              type="text"
              list="dnd5e-classes-list"
              required
              value={current.classe}
              onChange={(e) => updateFn((p) => ({ ...p, classe: e.target.value }))}
              onBlur={() => onInstantBlurSave?.(current)}
              placeholder="Guerreiro"
              className={`${INPUT_CLS} col-span-2`}
            />
            <datalist id="dnd5e-classes-list">
              {Object.keys(CLASS_PRESETS).map((cls) => (
                <option key={cls} value={cls} />
              ))}
            </datalist>
            <input
              type="number"
              min={1}
              max={20}
              value={current.nivel}
              onChange={(e) =>
                updateFn((p) => ({ ...p, nivel: Number(e.target.value) || 1 }))
              }
              onBlur={() => onInstantBlurSave?.(current)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_CLS}>Raça</label>
          <input
            type="text"
            required
            value={current.racaEspecie}
            onChange={(e) => updateFn((p) => ({ ...p, racaEspecie: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Anão da Colina"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>Antecedente</label>
          <input
            type="text"
            value={current.antecedente}
            onChange={(e) => updateFn((p) => ({ ...p, antecedente: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Soldado, Acólito..."
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>Nome do Jogador</label>
          <input
            type="text"
            value={current.nomeJogador}
            onChange={(e) => updateFn((p) => ({ ...p, nomeJogador: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Seu nome"
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>Tendência</label>
          <input
            type="text"
            value={current.tendencia}
            onChange={(e) => updateFn((p) => ({ ...p, tendencia: e.target.value }))}
            onBlur={() => onInstantBlurSave?.(current)}
            placeholder="Leal e Bom"
            className={INPUT_CLS}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={LABEL_CLS}>XP</label>
            <input
              type="number"
              min={0}
              value={current.xp}
              onChange={(e) => updateFn((p) => ({ ...p, xp: Number(e.target.value) || 0 }))}
              onBlur={() => onInstantBlurSave?.(current)}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Inspiração</label>
            <input
              type="number"
              min={0}
              value={current.inspiracao}
              onChange={(e) =>
                updateFn((p) => ({ ...p, inspiracao: Math.max(0, Number(e.target.value) || 0) }))
              }
              onBlur={() => onInstantBlurSave?.(current)}
              className={INPUT_CLS}
            />
          </div>
        </div>
      </div>

      <div className="relic-divider" />

      {sheetTab === 'ficha' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ABILITIES.map((ab) => {
                const val = current.scores[ab.key];
                const mod = calcMod(val);
                return (
                  <div key={ab.key} className={`${SUBPANEL_CLS} p-2 text-center`}>
                    <span className="block text-[10px] font-bold tracking-wider text-zinc-400">
                      {ab.label}
                    </span>
                    <button
                      type="button"
                      disabled={rollingAction}
                      onClick={() =>
                        onRoll(`${current.nome || 'Ficha'} · ${ab.short}`, '1d20', mod)
                      }
                      title="Rolar teste de atributo (1d20)"
                      className="mt-0.5 inline-flex items-center justify-center gap-1 text-base font-extrabold text-amber-400 hover:text-amber-300"
                    >
                      {fmtMod(mod)}
                      <Dices className="h-3 w-3 opacity-80" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={val}
                      onChange={(e) =>
                        updateFn((p) => ({
                          ...p,
                          scores: { ...p.scores, [ab.key]: Number(e.target.value) || 10 },
                        }))
                      }
                      onBlur={() => onInstantBlurSave?.(current)}
                      className="mt-1 w-14 rounded border border-zinc-700/60 bg-zinc-900/75 text-center text-xs text-zinc-100"
                    />
                  </div>
                );
              })}
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-1.5 text-xs`}>
              <div className="flex justify-between text-zinc-300">
                <span>Bônus de Proficiência</span>
                <strong className="text-amber-400">+{profBonus}</strong>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Sabedoria Passiva (Percepção)</span>
                <strong className="text-amber-400">{sabedoriaPassivaPreview}</strong>
              </div>
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-2`}>
              <h3 className="text-xs font-bold tracking-wide text-zinc-200">
                Testes de Resistência
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {ABILITIES.map((ab) => {
                  const marked = current.profTr.includes(ab.key);
                  const total = calcMod(current.scores[ab.key]) + (marked ? profBonus : 0);
                  return (
                    <div
                      key={ab.key}
                      className="flex items-center justify-between rounded border border-zinc-700/40 bg-zinc-900/60 px-2 py-1"
                    >
                      <label className="flex items-center gap-1.5 text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={marked}
                          onChange={() => {
                            const next = {
                              ...current,
                              profTr: toggleInList(current.profTr, ab.key),
                            };
                            updateFn(() => next);
                            onInstantBlurSave?.(next);
                          }}
                        />
                        {ab.short}
                      </label>
                      <button
                        type="button"
                        disabled={rollingAction}
                        onClick={() =>
                          onRoll(`${current.nome || 'Ficha'} · TR ${ab.short}`, '1d20', total)
                        }
                        className="inline-flex items-center gap-1 text-amber-400 font-semibold hover:text-amber-300"
                      >
                        {fmtMod(total)}
                        <Dices className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-2`}>
              <h3 className="text-xs font-bold tracking-wide text-zinc-200">
                Perícias (clique para rolar)
              </h3>
              <div className="max-h-64 overflow-y-auto space-y-1 pr-1 text-xs">
                {SKILLS.map((sk) => {
                  const abKey: AbilityKey =
                    sk.abil === 'FOR'
                      ? 'forca'
                      : sk.abil === 'DES'
                        ? 'destreza'
                        : sk.abil === 'INT'
                          ? 'inteligencia'
                          : sk.abil === 'SAB'
                            ? 'sabedoria'
                            : 'carisma';
                  const trained = current.profSkills.includes(sk.id);
                  const total = calcMod(current.scores[abKey]) + (trained ? profBonus : 0);
                  return (
                    <div
                      key={sk.id}
                      className="flex items-center justify-between rounded border border-zinc-700/35 bg-zinc-900/55 px-2 py-1"
                    >
                      <label className="flex items-center gap-1.5 text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={trained}
                          onChange={() => {
                            const next = {
                              ...current,
                              profSkills: toggleInList(current.profSkills, sk.id),
                            };
                            updateFn(() => next);
                            onInstantBlurSave?.(next);
                          }}
                        />
                        <span>{sk.label}</span>
                        <span className="text-[10px] text-zinc-400">({sk.abil})</span>
                      </label>
                      <button
                        type="button"
                        disabled={rollingAction}
                        onClick={() =>
                          onRoll(`${current.nome || 'Ficha'} · ${sk.label}`, '1d20', total)
                        }
                        className="inline-flex items-center gap-1 rounded border border-zinc-700/60 bg-zinc-950/75 px-1.5 py-0.5 text-amber-400 font-semibold hover:border-amber-400"
                      >
                        {fmtMod(total)}
                        <Dices className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className={`${SUBPANEL_CLS} p-3 space-y-3`}>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={LABEL_CLS}>CA</label>
                  <input
                    type="number"
                    min={1}
                    value={current.ca}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, ca: Number(e.target.value) || 10 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Iniciativa</label>
                  <button
                    type="button"
                    disabled={rollingAction}
                    onClick={() =>
                      onRoll(`${current.nome || 'Ficha'} · Iniciativa`, '1d20', modDestreza)
                    }
                    className="w-full flex items-center justify-between rounded-lg border border-zinc-700/60 bg-zinc-900/70 px-3 py-1.5 text-sm font-semibold text-amber-400 hover:border-amber-400"
                  >
                    <span>{fmtMod(modDestreza)}</span>
                    <Dices className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div>
                  <label className={LABEL_CLS}>Desloc.</label>
                  <input
                    type="number"
                    min={0}
                    value={current.deslocamento}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, deslocamento: Number(e.target.value) || 0 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={LABEL_CLS}>PV Máx</label>
                  <input
                    type="number"
                    min={1}
                    value={current.pvMax}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, pvMax: Number(e.target.value) || 1 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>PV Atuais</label>
                  <input
                    type="number"
                    min={0}
                    max={current.pvMax}
                    value={current.pvAtual}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, pvAtual: Number(e.target.value) || 0 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>PV Temp.</label>
                  <input
                    type="number"
                    min={0}
                    value={current.pvTemporarios}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, pvTemporarios: Number(e.target.value) || 0 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className={LABEL_CLS}>Dados Vida</label>
                  <input
                    type="text"
                    value={current.dadosVida}
                    onChange={(e) => updateFn((p) => ({ ...p, dadosVida: e.target.value }))}
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Sucessos (0-3)</label>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={current.sucessosMorte}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, sucessosMorte: Number(e.target.value) || 0 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Fracassos (0-3)</label>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={current.fracassosMorte}
                    onChange={(e) =>
                      updateFn((p) => ({ ...p, fracassosMorte: Number(e.target.value) || 0 }))
                    }
                    onBlur={() => onInstantBlurSave?.(current)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-2.5`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-200">
                  Condições &amp; Exaustão
                </h3>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-zinc-400">Exaustão:</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={current.exaustao}
                    onChange={(e) => {
                      const val = Math.min(6, Math.max(0, Number(e.target.value) || 0));
                      updateFn((p) => ({ ...p, exaustao: val }));
                    }}
                    onBlur={() => onInstantBlurSave?.(current)}
                    className="w-12 rounded-lg border border-zinc-700/60 bg-zinc-900/80 px-1.5 py-0.5 text-center text-xs text-amber-300"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONDITIONS_5E.map((cond) => {
                  const active = current.condicoes.includes(cond);
                  return (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => {
                        const next = {
                          ...current,
                          condicoes: toggleInList(current.condicoes, cond),
                        };
                        updateFn(() => next);
                      }}
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                        active
                          ? 'border-red-400/70 bg-red-500/20 text-red-200'
                          : 'border-zinc-700/60 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {cond}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-2`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wide text-zinc-200">
                  Ataques e Magias
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateFn((p) => ({
                      ...p,
                      ataques: [...p.ataques, { nome: '', bonus: '', dano_tipo: '' }],
                    }))
                  }
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                >
                  + Linha
                </button>
              </div>
              {current.ataques.map((atk, idx) => {
                const atkBonus = parseBonusNum(atk.bonus);
                const dmgExpr = extractDamageExpr(atk.dano_tipo);
                return (
                  <div
                    key={idx}
                    className="space-y-1.5 rounded border border-zinc-700/45 bg-zinc-900/55 p-2"
                  >
                    <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5 items-center">
                      <input
                        type="text"
                        placeholder="Nome (ex: Espada)"
                        value={atk.nome}
                        onChange={(e) =>
                          updateFn((p) => ({
                            ...p,
                            ataques: p.ataques.map((item, i) =>
                              i === idx ? { ...item, nome: e.target.value } : item
                            ),
                          }))
                        }
                        onBlur={() => onInstantBlurSave?.(current)}
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        placeholder="Bônus (+5)"
                        value={atk.bonus}
                        onChange={(e) =>
                          updateFn((p) => ({
                            ...p,
                            ataques: p.ataques.map((item, i) =>
                              i === idx ? { ...item, bonus: e.target.value } : item
                            ),
                          }))
                        }
                        onBlur={() => onInstantBlurSave?.(current)}
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        placeholder="1d8+3 cortante"
                        value={atk.dano_tipo}
                        onChange={(e) =>
                          updateFn((p) => ({
                            ...p,
                            ataques: p.ataques.map((item, i) =>
                              i === idx ? { ...item, dano_tipo: e.target.value } : item
                            ),
                          }))
                        }
                        onBlur={() => onInstantBlurSave?.(current)}
                        className={INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateFn((p) => {
                            const filtered = p.ataques.filter((_, i) => i !== idx);
                            return {
                              ...p,
                              ataques:
                                filtered.length > 0
                                  ? filtered
                                  : [{ nome: '', bonus: '', dano_tipo: '' }],
                            };
                          })
                        }
                        title="Remover ataque"
                        className="rounded-lg border border-zinc-700/60 bg-zinc-950/75 p-2 text-zinc-400 hover:border-red-400/60 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {(atk.nome.trim() || atk.bonus.trim() || dmgExpr) && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={rollingAction}
                          onClick={() =>
                            onRoll(
                              `${atk.nome.trim() || 'Ataque'} (Acerto)`,
                              '1d20',
                              atkBonus
                            )
                          }
                          className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-zinc-950/75 px-2 py-0.5 text-[11px] text-amber-300 hover:border-amber-400"
                        >
                          <Dices className="h-3 w-3" />
                          Acerto ({fmtMod(atkBonus)})
                        </button>

                        {dmgExpr && (
                          <button
                            type="button"
                            disabled={rollingAction}
                            onClick={() =>
                              onRoll(`${atk.nome.trim() || 'Ataque'} (Dano)`, dmgExpr, 0)
                            }
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-zinc-950/75 px-2 py-0.5 text-[11px] text-emerald-300 hover:border-emerald-400"
                          >
                            <Dices className="h-3 w-3" />
                            Dano ({dmgExpr})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className={`${SUBPANEL_CLS} p-3 space-y-2`}>
              <h3 className="text-xs font-bold tracking-wide text-zinc-200">
                Moedas &amp; Equipamento
              </h3>
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    ['pc', 'PC'],
                    ['pp', 'PP'],
                    ['pe', 'PE'],
                    ['po', 'PO'],
                    ['pl', 'PL'],
                  ] as const
                ).map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">{lbl}</label>
                    <input
                      type="number"
                      min={0}
                      value={current.moedas[k]}
                      onChange={(e) =>
                        updateFn((p) => ({
                          ...p,
                          moedas: { ...p.moedas, [k]: Number(e.target.value) || 0 },
                        }))
                      }
                      onBlur={() => onInstantBlurSave?.(current)}
                      className={INPUT_CLS}
                    />
                  </div>
                ))}
              </div>
              <textarea
                rows={3}
                value={current.equipamentoTexto}
                onChange={(e) => updateFn((p) => ({ ...p, equipamentoTexto: e.target.value }))}
                onBlur={() => onInstantBlurSave?.(current)}
                placeholder="Equipamentos (um por linha ou separados por vírgula)..."
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className={`${SUBPANEL_CLS} p-3 space-y-2.5`}>
              <div>
                <label className={LABEL_CLS}>Traços de Personalidade</label>
                <textarea
                  rows={2}
                  value={current.tracos}
                  onChange={(e) => updateFn((p) => ({ ...p, tracos: e.target.value }))}
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Ideais</label>
                <textarea
                  rows={2}
                  value={current.ideais}
                  onChange={(e) => updateFn((p) => ({ ...p, ideais: e.target.value }))}
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Ligações</label>
                <textarea
                  rows={2}
                  value={current.ligacoes}
                  onChange={(e) => updateFn((p) => ({ ...p, ligacoes: e.target.value }))}
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Defeitos</label>
                <textarea
                  rows={2}
                  value={current.defeitos}
                  onChange={(e) => updateFn((p) => ({ ...p, defeitos: e.target.value }))}
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Idiomas e Outras Proficiências</label>
                <textarea
                  rows={2}
                  value={current.idiomasProf}
                  onChange={(e) => updateFn((p) => ({ ...p, idiomasProf: e.target.value }))}
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Características e Habilidades</label>
                <textarea
                  rows={3}
                  value={current.caracteristicasHab}
                  onChange={(e) =>
                    updateFn((p) => ({ ...p, caracteristicasHab: e.target.value }))
                  }
                  onBlur={() => onInstantBlurSave?.(current)}
                  className={INPUT_CLS}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {sheetTab === 'bio' && (
        <SheetBioTab
          current={current}
          updateFn={updateFn}
          onInstantBlurSave={onInstantBlurSave}
        />
      )}

      {sheetTab === 'magias' && (
        <SheetSpellsTab
          current={current}
          updateFn={updateFn}
          onInstantBlurSave={onInstantBlurSave}
        />
      )}
    </div>
  );
}