import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  HelpCircle,
  Plus,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  Wand2,
} from 'lucide-react';
import {
  CLASSES_DATA,
  CREATION_STEPS,
  FEAT_OVERVIEW,
  FEATS_DATA,
  MONSTERS_DATA,
  RACES_DATA,
  SPELLS_DATA,
  type RaceCategory,
  type WikiSpellEntry,
} from '../data/wiki';
import { useTable } from '../context/useTable';
import { apiFetch } from '../lib/api';
import type { Character } from '../types/character';

type WikiSection = 'home' | 'creation' | 'feats' | 'classes' | 'races' | 'spells' | 'bestiary';

const SECTIONS: {
  id: Exclude<WikiSection, 'home'>;
  title: string;
  description: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'creation',
    title: 'Criação de Fichas',
    description: 'Passo a passo para montar seu personagem do nível 1.',
    icon: BookOpen,
  },
  {
    id: 'feats',
    title: 'Talentos',
    description: 'O que são talentos e a lista completa para consulta.',
    icon: Sparkles,
  },
  {
    id: 'classes',
    title: 'Classes & Subclasses',
    description: 'Dados de vida, atributos principais e arquétipos.',
    icon: Swords,
  },
  {
    id: 'races',
    title: 'Raças',
    description: 'Linhagens comuns, exóticas, monstruosas, cenários e mais.',
    icon: Users,
  },
  {
    id: 'spells',
    title: 'Magias',
    description: 'Grimório SRD 5e com filtros por círculo, escola e adição direta à ficha.',
    icon: Wand2,
  },
  {
    id: 'bestiary',
    title: 'Bestiário',
    description: 'Monstros clássicos prontos para enviar direto ao Escudo do Mestre.',
    icon: Skull,
  },
];

const RACE_CATEGORIES: ('All' | RaceCategory)[] = [
  'All',
  'Common',
  'Exotic',
  'Monstrous',
  'Setting Specific',
  'Custom',
  'Unearthed Arcana',
];

const SPELL_SCHOOLS = [
  'Todas',
  'Abjuração',
  'Adivinhação',
  'Conjuração',
  'Encantamento',
  'Evocação',
  'Necromancia',
  'Transmutação',
];

export function Wiki() {
  const { activeCampaignId, actorId, enqueueMonster } = useTable();
  const [section, setSection] = useState<WikiSection>('home');
  const [search, setSearch] = useState('');
  const [raceCategory, setRaceCategory] = useState<'All' | RaceCategory>('All');
  const [spellLevel, setSpellLevel] = useState<'all' | number>('all');
  const [spellSchool, setSpellSchool] = useState<string>('Todas');

  const [characters, setCharacters] = useState<Character[]>([]);
  const [targetCharId, setTargetCharId] = useState<string>('');
  const [addedSpellId, setAddedSpellId] = useState<string | null>(null);
  const [queuedMonsterId, setQueuedMonsterId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadChars() {
      try {
        const path = activeCampaignId
          ? `/characters?campaignId=${encodeURIComponent(activeCampaignId)}`
          : '/characters';
        const data = await apiFetch<Character[]>(path);
        if (!active) return;
        const editableOnly = data.filter((c) => !c.acesso_restrito);
        setCharacters(editableOnly);
        setTargetCharId((prev) =>
          prev && editableOnly.some((c) => c.id === prev) ? prev : (editableOnly[0]?.id ?? '')
        );
      } catch {
        // silencioso na wiki
      }
    }
    void loadChars();
    return () => {
      active = false;
    };
  }, [activeCampaignId, actorId]);

  const query = search.trim().toLowerCase();

  const filteredSteps = useMemo(() => {
    if (!query) return CREATION_STEPS;
    return CREATION_STEPS.filter(
      (s) => s.title.toLowerCase().includes(query) || s.details.toLowerCase().includes(query)
    );
  }, [query]);

  const filteredClasses = useMemo(() => {
    if (!query) return CLASSES_DATA;
    return CLASSES_DATA.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.summary.toLowerCase().includes(query) ||
        c.primaryAbility.toLowerCase().includes(query) ||
        c.subclasses.some(
          (sub) =>
            sub.name.toLowerCase().includes(query) || sub.summary.toLowerCase().includes(query)
        )
    );
  }, [query]);

  const filteredFeats = useMemo(() => {
    if (!query) return FEATS_DATA;
    return FEATS_DATA.filter(
      (f) =>
        f.name.toLowerCase().includes(query) ||
        f.summary.toLowerCase().includes(query) ||
        (f.prerequisite && f.prerequisite.toLowerCase().includes(query))
    );
  }, [query]);

  const filteredRaces = useMemo(() => {
    return RACES_DATA.filter((r) => {
      const matchesCat = raceCategory === 'All' || r.category === raceCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        r.name.toLowerCase().includes(query) ||
        r.category.toLowerCase().includes(query) ||
        r.summary.toLowerCase().includes(query)
      );
    });
  }, [query, raceCategory]);

  const filteredSpells = useMemo(() => {
    return SPELLS_DATA.filter((sp) => {
      if (spellLevel !== 'all' && sp.level !== spellLevel) return false;
      if (spellSchool !== 'Todas' && sp.school !== spellSchool) return false;
      if (!query) return true;
      return (
        sp.name.toLowerCase().includes(query) ||
        sp.school.toLowerCase().includes(query) ||
        sp.summary.toLowerCase().includes(query) ||
        sp.classes.some((cls) => cls.toLowerCase().includes(query))
      );
    });
  }, [query, spellLevel, spellSchool]);

  const filteredMonsters = useMemo(() => {
    if (!query) return MONSTERS_DATA;
    return MONSTERS_DATA.filter(
      (m) =>
        m.name.toLowerCase().includes(query) ||
        m.type.toLowerCase().includes(query) ||
        m.cr.toLowerCase().includes(query) ||
        m.summary.toLowerCase().includes(query)
    );
  }, [query]);

  async function handleAddSpellToCharacter(spell: WikiSpellEntry) {
    const target = characters.find((c) => c.id === targetCharId);
    if (!target) {
      setFeedbackError('Crie ou selecione um personagem na campanha ativa para adicionar magias.');
      return;
    }

    try {
      setFeedbackError(null);
      const currentConj = target.conjuracao ?? {
        classe: '',
        habilidade: '',
        cd_tr: null,
        bonus_ataque: null,
        truques: [],
        magias: [],
      };

      const nextConj =
        spell.level === 0
          ? {
              ...currentConj,
              truques: Array.from(new Set([...(currentConj.truques ?? []), spell.name])),
            }
          : {
              ...currentConj,
              magias: (currentConj.magias ?? []).some(
                (m) => m.nome.toLowerCase() === spell.name.toLowerCase()
              )
                ? currentConj.magias
                : [
                    ...(currentConj.magias ?? []),
                    { nome: spell.name, circulo: spell.level, preparada: true },
                  ],
            };

      const updated = await apiFetch<Character>(`/characters/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ conjuracao: nextConj }),
      });

      setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setAddedSpellId(spell.id);
      setTimeout(() => setAddedSpellId((curr) => (curr === spell.id ? null : curr)), 1800);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Erro ao adicionar magia');
    }
  }

  function openSection(target: Exclude<WikiSection, 'home'>) {
    setSearch('');
    setRaceCategory('All');
    setSpellLevel('all');
    setSpellSchool('Todas');
    setFeedbackError(null);
    setSection(target);
  }

  if (section === 'home') {
    return (
      <div className="w-full max-w-5xl space-y-6">
        <section className="grimoire-panel rounded-2xl p-6 sm:p-7 space-y-2 text-center">
          <h2 className="font-display text-xl font-bold text-amber-300">
            Bem-vindo à Wiki do TableMvp5e
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl mx-auto leading-relaxed">
            Aqui você encontra guias rápidos de D&amp;D 5e, magias integradas à sua ficha e
            monstros prontos para enviar ao Escudo do Mestre.
          </p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SECTIONS.map(({ id, title, description, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => openSection(id)}
              className="relic-card rounded-2xl p-5 text-left space-y-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 group-hover:border-amber-400">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-zinc-100 group-hover:text-amber-300 transition">
                  {title}
                </h3>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">{description}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl space-y-5">
      <div className="grimoire-panel rounded-2xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setSearch('');
            setRaceCategory('All');
            setSection('home');
          }}
          className="arcane-btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para a Wiki
        </button>

        <div className="relative sm:w-72">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar nesta seção..."
            className="w-full rounded-xl border border-zinc-700/60 bg-zinc-950/75 pl-9 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      {feedbackError && (
        <div className="rounded-xl border border-red-500/45 bg-red-950/50 px-4 py-3 text-xs text-red-200">
          {feedbackError}
        </div>
      )}

      {section === 'creation' && (
        <section className="grimoire-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-zinc-100">Como Criar uma Ficha</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredSteps.map((st) => (
              <div key={st.step} className="relic-card rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/15 text-[11px] font-bold text-amber-300">
                    {st.step}
                  </span>
                  <h3 className="text-sm font-bold text-zinc-100">{st.title}</h3>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{st.details}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === 'feats' && (
        <div className="space-y-4">
          <section className="grimoire-panel rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-amber-300">{FEAT_OVERVIEW.title}</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              {FEAT_OVERVIEW.description}
            </p>
          </section>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-zinc-100">Talentos</h2>
            </div>
            <span className="text-xs text-zinc-400">{filteredFeats.length} talentos</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFeats.map((feat) => (
              <div key={feat.id} className="relic-card rounded-2xl p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-300">{feat.name}</h3>
                  {feat.prerequisite && (
                    <span className="shrink-0 text-[10px] px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-amber-200">
                      {feat.prerequisite}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{feat.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'classes' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Swords className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-zinc-100">Classes e Subclasses</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredClasses.map((cls) => (
              <div key={cls.id} className="relic-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-amber-300">{cls.name}</h3>
                    <p className="text-xs text-zinc-400">
                      Dado de Vida: <strong className="text-zinc-200">{cls.hitDie}</strong> ·
                      Principal: <strong className="text-zinc-200">{cls.primaryAbility}</strong>
                    </p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded border border-zinc-700/60 bg-zinc-950/70 text-zinc-300">
                    TR: {cls.saves}
                  </span>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">{cls.summary}</p>

                <div className="relic-divider" />

                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Shield className="h-3.5 w-3.5 text-amber-400" />
                    Subclasses
                  </span>
                  {cls.subclasses.map((sub) => (
                    <div
                      key={sub.name}
                      className="rounded-xl border border-zinc-700/45 bg-zinc-950/60 px-3 py-2 text-xs"
                    >
                      <strong className="text-zinc-100">{sub.name}: </strong>
                      <span className="text-zinc-300">{sub.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === 'races' && (
        <div className="space-y-4">
          <div className="grimoire-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {RACE_CATEGORIES.map((cat) => {
                const active = raceCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRaceCategory(cat)}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                      active ? 'arcane-btn-primary' : 'arcane-btn-secondary'
                    }`}
                  >
                    {cat === 'All' ? 'Todas' : cat}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-zinc-400">{filteredRaces.length} raças</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRaces.map((race) => (
              <div key={race.id} className="relic-card rounded-2xl p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-300">{race.name}</h3>
                  <span className="shrink-0 text-[10px] px-2 py-0.5 rounded border border-zinc-700/60 bg-zinc-950/75 text-zinc-300">
                    {race.category}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{race.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'spells' && (
        <div className="space-y-4">
          <div className="grimoire-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpellLevel('all')}
                  className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                    spellLevel === 'all' ? 'arcane-btn-primary' : 'arcane-btn-secondary'
                  }`}
                >
                  Todos
                </button>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpellLevel(lvl)}
                    className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                      spellLevel === lvl ? 'arcane-btn-primary' : 'arcane-btn-secondary'
                    }`}
                  >
                    {lvl === 0 ? 'Truque' : `${lvl}º`}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <select
                  value={spellSchool}
                  onChange={(e) => setSpellSchool(e.target.value)}
                  className="rounded-xl border border-zinc-700/60 bg-zinc-950/80 px-2.5 py-1.5 text-zinc-100"
                >
                  {SPELL_SCHOOLS.map((sch) => (
                    <option key={sch} value={sch}>
                      Escola: {sch}
                    </option>
                  ))}
                </select>
                {characters.length > 0 && (
                  <select
                    value={targetCharId}
                    onChange={(e) => setTargetCharId(e.target.value)}
                    className="rounded-xl border border-amber-500/35 bg-zinc-950/80 px-2.5 py-1.5 text-amber-300"
                  >
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Ficha: {c.nome}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSpells.map((sp) => (
              <div key={sp.id} className="relic-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-300">{sp.name}</h3>
                    <p className="text-[11px] text-zinc-400">
                      {sp.level === 0 ? 'Truque' : `${sp.level}º Círculo`} · {sp.school}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void handleAddSpellToCharacter(sp);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20"
                  >
                    {addedSpellId === sp.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-300">Adicionada</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>Add Ficha</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-zinc-300">
                  <span>
                    <strong className="text-zinc-400">Tempo:</strong> {sp.castingTime}
                  </span>
                  <span>
                    <strong className="text-zinc-400">Alcance:</strong> {sp.range}
                  </span>
                  <span>
                    <strong className="text-zinc-400">Comp.:</strong> {sp.components}
                  </span>
                  <span>
                    <strong className="text-zinc-400">Duração:</strong> {sp.duration}
                  </span>
                </div>

                <p className="text-xs text-zinc-200 leading-relaxed">{sp.summary}</p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {sp.classes.map((cls) => (
                    <span
                      key={cls}
                      className="rounded-md border border-zinc-700/60 bg-zinc-950/75 px-2 py-0.5 text-[10px] text-zinc-400"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'bestiary' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Skull className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-zinc-100">Bestiário SRD 5e</h2>
            </div>
            <span className="text-xs text-zinc-400">{filteredMonsters.length} criaturas</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMonsters.map((mon) => (
              <div key={mon.id} className="relic-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-300">{mon.name}</h3>
                    <p className="text-[11px] text-zinc-400">
                      {mon.type} · ND {mon.cr}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      enqueueMonster({
                        name: mon.name,
                        cr: mon.cr,
                        ac: mon.ac,
                        hp: mon.hp,
                        dexMod: mon.dexMod,
                      });
                      setQueuedMonsterId(mon.id);
                      setTimeout(
                        () => setQueuedMonsterId((curr) => (curr === mon.id ? null : curr)),
                        1800
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    {queuedMonsterId === mon.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-300">Na fila do Mapa</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>Enviar p/ Mapa</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-lg border border-zinc-700/50 bg-zinc-950/75 px-2 py-1">
                    <span className="text-zinc-400">CA: </span>
                    <strong className="text-zinc-100">{mon.ac}</strong>
                  </div>
                  <div className="rounded-lg border border-zinc-700/50 bg-zinc-950/75 px-2 py-1">
                    <span className="text-zinc-400">PV: </span>
                    <strong className="text-zinc-100">{mon.hp}</strong>
                  </div>
                  <div className="rounded-lg border border-zinc-700/50 bg-zinc-950/75 px-2 py-1 truncate">
                    <span className="text-zinc-400">Desl: </span>
                    <strong className="text-zinc-100">{mon.speed}</strong>
                  </div>
                </div>

                <p className="text-[11px] font-semibold text-amber-200/90">{mon.attacks}</p>
                <p className="text-xs text-zinc-300 leading-relaxed">{mon.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
