import { Router } from 'express';
import { isCampaignMaster } from '../lib/authz';
import { evaluateDiceExpression, type RollEvaluation, type RollMode } from '../lib/dice';
import { handleDbError, isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';
import type { RequestWithAuth } from '../middleware/auth';

export const rollsRouter = Router();

function getCampaignFilter(query: Record<string, unknown>): string {
  const raw = query.campaignId ?? query.campanha_id;
  return typeof raw === 'string' ? raw.trim() : '';
}

rollsRouter.get('/', async (req, res) => {
  const campaignId = getCampaignFilter(req.query);

  if (campaignId && !isValidUuid(campaignId)) {
    res.status(400).json({ error: 'campaignId inválido' });
    return;
  }

  let query = supabaseAdmin
    .from('rolagens')
    .select('*')
    .order('criado_em', { ascending: false })
    .limit(50);

  if (campaignId) {
    query = query.eq('campanha_id', campaignId);
  }

  const { data, error } = await query;

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.json(data);
});

rollsRouter.post('/', async (req: RequestWithAuth, res) => {
  const body = (req.body ?? {}) as {
    campanha_id?: string;
    personagem_id?: string | null;
    autor_id?: string;
    expressao?: string;
    modificador_extra?: number;
    vantagem?: RollMode;
  };

  const resolvedAuthorId = req.authUser?.id || body.autor_id?.trim() || '';

  if (!body.campanha_id?.trim() || !resolvedAuthorId || !body.expressao?.trim()) {
    res.status(400).json({ error: 'campanha_id, autor_id e expressao são obrigatórios' });
    return;
  }

  if (!isValidUuid(body.campanha_id) || !isValidUuid(resolvedAuthorId)) {
    res.status(400).json({ error: 'campanha_id e autor_id devem ser UUIDs válidos' });
    return;
  }

  const personagemId = body.personagem_id?.trim() || null;
  if (personagemId && !isValidUuid(personagemId)) {
    res.status(400).json({ error: 'personagem_id inválido' });
    return;
  }

  const mode: RollMode =
    body.vantagem === 'vantagem' || body.vantagem === 'desvantagem' ? body.vantagem : 'normal';

  let evaluated: RollEvaluation;
  try {
    evaluated = evaluateDiceExpression(body.expressao, Number(body.modificador_extra) || 0, mode);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Expressão inválida' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('rolagens')
    .insert({
      campanha_id: body.campanha_id.trim(),
      personagem_id: personagemId,
      autor_id: resolvedAuthorId,
      expressao: evaluated.expressao,
      resultado_total: evaluated.resultado_total,
      detalhes: evaluated.detalhes,
    })
    .select()
    .single();

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.status(201).json(data);
});

rollsRouter.delete('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');

  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de rolagem inválido' });
    return;
  }

  if (req.authUser) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('rolagens')
      .select('id, campanha_id, autor_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Rolagem não encontrada' });
      return;
    }
    const isMaster = await isCampaignMaster(existing.campanha_id, req.authUser.id);
    if (existing.autor_id !== req.authUser.id && !isMaster) {
      res.status(403).json({ error: 'Sem permissão para apagar esta rolagem' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('rolagens')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Rolagem não encontrada' });
    return;
  }

  res.status(204).send();
});

rollsRouter.delete('/', async (req: RequestWithAuth, res) => {
  const campaignId = getCampaignFilter(req.query);

  if (campaignId && !isValidUuid(campaignId)) {
    res.status(400).json({ error: 'campaignId inválido' });
    return;
  }

  if (req.authUser) {
    if (!campaignId) {
      res.status(400).json({ error: 'campaignId é obrigatório para limpar o histórico' });
      return;
    }
    const isMaster = await isCampaignMaster(campaignId, req.authUser.id);
    if (!isMaster) {
      res.status(403).json({ error: 'Apenas o mestre pode limpar o histórico da campanha' });
      return;
    }
  }

  let query = supabaseAdmin.from('rolagens').delete();
  query = campaignId ? query.eq('campanha_id', campaignId) : query.not('id', 'is', null);

  const { error } = await query;

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.status(204).send();
});
