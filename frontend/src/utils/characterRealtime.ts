import type { Character } from '../types/character';
import { calcMod, calcProf } from './characterSheet';

export function mergeRealtimeCharacterRow(
  existing: Character,
  incoming: Partial<Character> & { id: string }
): Character {
  if (existing.acesso_restrito) {
    return {
      ...existing,
      nome: incoming.nome ?? existing.nome,
      nome_jogador: incoming.nome_jogador !== undefined ? incoming.nome_jogador : existing.nome_jogador,
      raca_especie: incoming.raca_especie ?? existing.raca_especie,
      classe: incoming.classe ?? existing.classe,
      nivel: incoming.nivel ?? existing.nivel,
      ca: incoming.ca ?? existing.ca,
      pv_atual: incoming.pv_atual ?? existing.pv_atual,
      pv_max: incoming.pv_max ?? existing.pv_max,
      pv_temporarios: incoming.pv_temporarios ?? existing.pv_temporarios,
      exaustao: incoming.exaustao ?? existing.exaustao,
      acesso_restrito: true,
    };
  }

  const merged = { ...existing, ...incoming };
  const modificadores = {
    forca: calcMod(merged.forca ?? 10),
    destreza: calcMod(merged.destreza ?? 10),
    constituicao: calcMod(merged.constituicao ?? 10),
    inteligencia: calcMod(merged.inteligencia ?? 10),
    sabedoria: calcMod(merged.sabedoria ?? 10),
    carisma: calcMod(merged.carisma ?? 10),
  };
  const bonus_proficiencia = calcProf(merged.nivel);
  const trSet = new Set(merged.proficiencias_tr ?? []);
  const testes_resistencia: Record<string, number> = {
    forca: modificadores.forca + (trSet.has('forca') ? bonus_proficiencia : 0),
    destreza: modificadores.destreza + (trSet.has('destreza') ? bonus_proficiencia : 0),
    constituicao: modificadores.constituicao + (trSet.has('constituicao') ? bonus_proficiencia : 0),
    inteligencia: modificadores.inteligencia + (trSet.has('inteligencia') ? bonus_proficiencia : 0),
    sabedoria: modificadores.sabedoria + (trSet.has('sabedoria') ? bonus_proficiencia : 0),
    carisma: modificadores.carisma + (trSet.has('carisma') ? bonus_proficiencia : 0),
  };
  const percepcaoTrained = (merged.pericias_treinadas ?? []).includes('percepcao');
  const sabedoria_passiva =
    10 + modificadores.sabedoria + (percepcaoTrained ? bonus_proficiencia : 0);

  return {
    ...merged,
    modificadores,
    bonus_proficiencia,
    testes_resistencia,
    sabedoria_passiva,
  };
}
