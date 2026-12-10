import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCharacterRest,
  buildCharacterCreatePayload,
  buildCharacterPatchPayload,
  calcModifier,
  calcProficiencyBonus,
  enrichCharacter,
} from '../src/lib/characterSheet';
import { evaluateDiceExpression } from '../src/lib/dice';
import { isValidUuid } from '../src/lib/httpErrors';

test('calcModifier e calcProficiencyBonus seguem regras da 5e', () => {
  assert.equal(calcModifier(10), 0);
  assert.equal(calcModifier(8), -1);
  assert.equal(calcModifier(18), 4);
  assert.equal(calcProficiencyBonus(1), 2);
  assert.equal(calcProficiencyBonus(5), 3);
  assert.equal(calcProficiencyBonus(9), 4);
  assert.equal(calcProficiencyBonus(17), 6);
});

test('buildCharacterPatchPayload aceita atualização parcial de pv_atual e deslocamento 0', () => {
  const hpPatch = buildCharacterPatchPayload({ pv_atual: 0 });
  assert.equal(hpPatch.error, undefined);
  assert.deepEqual(hpPatch.payload, { pv_atual: 0 });

  const speedPatch = buildCharacterPatchPayload({ deslocamento: 0 });
  assert.equal(speedPatch.error, undefined);
  assert.deepEqual(speedPatch.payload, { deslocamento: 0 });

  const emptyName = buildCharacterPatchPayload({ nome: '   ' });
  assert.ok(emptyName.error);
});

test('buildCharacterCreatePayload preserva 0 em deslocamento e pv_atual', () => {
  const created = buildCharacterCreatePayload({
    campanha_id: '11111111-1111-1111-1111-111111111111',
    jogador_id: '22222222-2222-2222-2222-222222222222',
    nome: 'Thoren',
    raca_especie: 'Anão',
    classe: 'Guerreiro',
    deslocamento: 0,
    pv_max: 12,
    pv_atual: 0,
  });

  assert.equal(created.deslocamento, 0);
  assert.equal(created.pv_atual, 0);
  assert.equal(created.pv_max, 12);
});

test('enrichCharacter calcula modificadores, perícias e sabedoria passiva', () => {
  const enriched = enrichCharacter({
    nivel: 5,
    forca: 16,
    destreza: 14,
    constituicao: 14,
    inteligencia: 10,
    sabedoria: 12,
    carisma: 8,
    proficiencias_tr: ['forca', 'constituicao'],
    pericias_treinadas: ['percepcao'],
    inspiracao: 1,
  });

  assert.equal(enriched.bonus_proficiencia, 3);
  assert.equal(enriched.modificadores.forca, 3);
  assert.equal(enriched.testes_resistencia.forca, 6);
  assert.equal(enriched.pericias.percepcao, 4);
  assert.equal(enriched.sabedoria_passiva, 14);
});

test('evaluateDiceExpression rola dentro do intervalo esperado e aplica modificadores', () => {
  const res = evaluateDiceExpression('2d6+3', 2);
  assert.equal(res.expressao, '2d6+3+2');
  assert.equal(res.detalhes.modifier, 5);
  assert.equal(res.detalhes.rolls[0].faces, 6);
  assert.equal(res.detalhes.rolls[0].values.length, 2);
  for (const val of res.detalhes.rolls[0].values) {
    assert.ok(val >= 1 && val <= 6);
  }
  assert.equal(res.resultado_total, res.detalhes.rolls[0].subtotal + 5);

  assert.throws(() => evaluateDiceExpression('abc'));
});

test('isValidUuid valida UUIDs corretamente', () => {
  assert.equal(isValidUuid('11111111-1111-1111-1111-111111111111'), true);
  assert.equal(isValidUuid('nao-eh-uuid'), false);
});

test('evaluateDiceExpression suporta expressões compostas e vantagem/desvantagem', () => {
  const compound = evaluateDiceExpression('1d20+1d4+3', 1);
  assert.equal(compound.detalhes.rolls.length, 2);
  assert.equal(compound.detalhes.modifier, 4);
  assert.equal(
    compound.resultado_total,
    compound.detalhes.rolls[0].subtotal + compound.detalhes.rolls[1].subtotal + 4
  );

  const adv = evaluateDiceExpression('1d20+5', 0, 'vantagem');
  assert.equal(adv.detalhes.mode, 'vantagem');
  assert.equal(adv.detalhes.rolls[0].values.length, 2);
  assert.equal(
    adv.detalhes.rolls[0].kept,
    Math.max(adv.detalhes.rolls[0].values[0], adv.detalhes.rolls[0].values[1])
  );

  const dis = evaluateDiceExpression('2d20kl1+2');
  assert.equal(dis.detalhes.mode, 'desvantagem');
  assert.equal(
    dis.detalhes.rolls[0].kept,
    Math.min(dis.detalhes.rolls[0].values[0], dis.detalhes.rolls[0].values[1])
  );
});

test('applyCharacterRest restaura PV, slots e reduz exaustão corretamente', () => {
  const shortRest = applyCharacterRest({ pv_max: 24, pv_atual: 10 }, 'short', 8);
  assert.equal(shortRest.pv_atual, 18);

  const longRest = applyCharacterRest(
    {
      pv_max: 24,
      pv_atual: 5,
      exaustao: 2,
      espacos_magia: { '1': { max: 4, used: 3 }, '2': { max: 2, used: 2 } },
    },
    'long'
  );
  assert.equal(longRest.pv_atual, 24);
  assert.equal(longRest.pv_temporarios, 0);
  assert.deepEqual(longRest.testes_morte, { sucessos: 0, fracassos: 0 });
  assert.equal(longRest.exaustao, 1);
  assert.deepEqual(longRest.espacos_magia, {
    '1': { max: 4, used: 0 },
    '2': { max: 2, used: 0 },
  });
});
