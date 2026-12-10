import { Router } from 'express';
import { canModifyCharacter, getCampaignMasterId } from '../lib/authz';
import {
  applyCharacterRest,
  buildCharacterCreatePayload,
  buildCharacterPatchPayload,
  enrichCharacter,
  projectCharacterForViewer,
} from '../lib/characterSheet';
import { handleDbError, isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';
import type { RequestWithAuth } from '../middleware/auth';

export const charactersRouter = Router();

const EXTENDED_003_COLUMNS = ['espacos_magia', 'condicoes', 'exaustao'] as const;

function isMissingExtendedColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    Boolean(error.message && /espacos_magia|condicoes|exaustao/i.test(error.message))
  );
}

function stripExtendedColumns(payload: Record<string, any>): Record<string, any> {
  const copy = { ...payload };
  for (const col of EXTENDED_003_COLUMNS) {
    delete copy[col];
  }
  return copy;
}

charactersRouter.get('/', async (req: RequestWithAuth, res) => {
  const rawCampaignId = req.query.campaignId ?? req.query.campanha_id;
  const campaignId = typeof rawCampaignId === 'string' ? rawCampaignId.trim() : '';

  if (campaignId && !isValidUuid(campaignId)) {
    res.status(400).json({ error: 'campaignId inválido' });
    return;
  }

  let query = supabaseAdmin
    .from('personagens')
    .select('*')
    .order('criado_em', { ascending: false });

  if (campaignId) {
    query = query.eq('campanha_id', campaignId);
  }

  const { data, error } = await query;

  if (error) {
    handleDbError(res, error);
    return;
  }

  const rows = data ?? [];
  const campaignIds = Array.from(new Set(rows.map((r) => r.campanha_id).filter(Boolean)));
  const masterByCampaign = new Map<string, string | null>();

  if (campaignIds.length > 0) {
    const { data: campRows, error: campError } = await supabaseAdmin
      .from('campanhas')
      .select('id, mestre_id')
      .in('id', campaignIds);

    if (campError) {
      handleDbError(res, campError);
      return;
    }

    for (const c of campRows ?? []) {
      masterByCampaign.set(c.id, c.mestre_id);
    }
  }

  const viewerId = req.authUser?.id ?? req.actorId ?? null;
  res.json(
    rows.map((row) =>
      projectCharacterForViewer(row, viewerId, masterByCampaign.get(row.campanha_id))
    )
  );
});

charactersRouter.get('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de personagem inválido' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('personagens')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Personagem não encontrado' });
    return;
  }

  const { masterId } = await getCampaignMasterId(data.campanha_id);
  const viewerId = req.authUser?.id ?? req.actorId ?? null;
  res.json(projectCharacterForViewer(data, viewerId, masterId));
});

charactersRouter.post('/', async (req: RequestWithAuth, res) => {
  const body = (req.body ?? {}) as Record<string, any>;

  const campanhaId = String(body.campanha_id ?? '').trim();
  const jogadorId = req.authUser?.id || req.actorId || String(body.jogador_id ?? '').trim();

  if (
    !campanhaId ||
    !jogadorId ||
    !String(body.nome ?? '').trim() ||
    !String(body.raca_especie ?? '').trim() ||
    !String(body.classe ?? '').trim()
  ) {
    res.status(400).json({
      error: 'campanha_id, jogador_id, nome, raca_especie e classe são obrigatórios',
    });
    return;
  }

  if (!isValidUuid(campanhaId) || !isValidUuid(jogadorId)) {
    res.status(400).json({ error: 'campanha_id e jogador_id devem ser UUIDs válidos' });
    return;
  }

  const payload = buildCharacterCreatePayload({ ...body, jogador_id: jogadorId });

  let { data, error } = await supabaseAdmin
    .from('personagens')
    .insert(payload)
    .select()
    .single();

  if (isMissingExtendedColumnError(error)) {
    ({ data, error } = await supabaseAdmin
      .from('personagens')
      .insert(stripExtendedColumns(payload))
      .select()
      .single());
  }

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.status(201).json(enrichCharacter(data));
});

charactersRouter.patch('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de personagem inválido' });
    return;
  }

  const actorId = req.authUser?.id ?? req.actorId ?? null;
  if (actorId || process.env.ALLOW_GUEST_MODE === 'false') {
    if (!actorId) {
      res.status(401).json({ error: 'Autenticação necessária' });
      return;
    }

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('personagens')
      .select('id, campanha_id, jogador_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Personagem não encontrado' });
      return;
    }
    const allowed = await canModifyCharacter(existing, actorId);
    if (!allowed) {
      res.status(403).json({ error: 'Apenas o jogador dono da ficha ou o mestre pode alterá-la' });
      return;
    }
  }

  const body = (req.body ?? {}) as Record<string, any>;
  const { payload, error: validationError } = buildCharacterPatchPayload(body);

  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  if (Object.keys(payload).length === 0) {
    res.status(400).json({ error: 'Nenhum campo válido informado para atualização' });
    return;
  }

  let { data, error } = await supabaseAdmin
    .from('personagens')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (isMissingExtendedColumnError(error)) {
    const fallbackPayload = stripExtendedColumns(payload);
    if (Object.keys(fallbackPayload).length === 0) {
      res.status(503).json({
        error:
          'Execute database/migrations/003_full_features.sql para persistir slots, condições e exaustão.',
      });
      return;
    }
    ({ data, error } = await supabaseAdmin
      .from('personagens')
      .update(fallbackPayload)
      .eq('id', id)
      .select()
      .maybeSingle());
  }

  if (error) {
    handleDbError(res, error, 'Personagem não encontrado');
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Personagem não encontrado' });
    return;
  }

  res.json(enrichCharacter(data));
});

charactersRouter.post('/:id/rest', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de personagem inválido' });
    return;
  }

  const { type, hitDiceHealed } = (req.body ?? {}) as {
    type?: 'short' | 'long';
    hitDiceHealed?: number;
  };

  if (type !== 'short' && type !== 'long') {
    res.status(400).json({ error: 'type deve ser "short" ou "long"' });
    return;
  }

  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('personagens')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    handleDbError(res, fetchError);
    return;
  }

  if (!existing) {
    res.status(404).json({ error: 'Personagem não encontrado' });
    return;
  }

  const actorId = req.authUser?.id ?? req.actorId ?? null;
  if (actorId || process.env.ALLOW_GUEST_MODE === 'false') {
    if (!actorId) {
      res.status(401).json({ error: 'Autenticação necessária' });
      return;
    }
    const allowed = await canModifyCharacter(existing, actorId);
    if (!allowed) {
      res.status(403).json({ error: 'Apenas o dono da ficha ou o mestre pode aplicar descanso' });
      return;
    }
  }

  const patch = applyCharacterRest(existing, type, Number(hitDiceHealed) || 0);

  let { data: updated, error: updateError } = await supabaseAdmin
    .from('personagens')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (isMissingExtendedColumnError(updateError)) {
    ({ data: updated, error: updateError } = await supabaseAdmin
      .from('personagens')
      .update(stripExtendedColumns(patch))
      .eq('id', id)
      .select()
      .single());
  }

  if (updateError) {
    handleDbError(res, updateError);
    return;
  }

  res.json(enrichCharacter(updated));
});

charactersRouter.delete('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');

  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de personagem inválido' });
    return;
  }

  const actorId = req.authUser?.id ?? req.actorId ?? null;
  if (actorId || process.env.ALLOW_GUEST_MODE === 'false') {
    if (!actorId) {
      res.status(401).json({ error: 'Autenticação necessária' });
      return;
    }

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('personagens')
      .select('id, campanha_id, jogador_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Personagem não encontrado' });
      return;
    }
    const allowed = await canModifyCharacter(existing, actorId);
    if (!allowed) {
      res.status(403).json({ error: 'Sem permissão para apagar este personagem' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('personagens')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Personagem não encontrado' });
    return;
  }

  res.status(204).send();
});
