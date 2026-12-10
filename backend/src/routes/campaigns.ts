import { randomUUID } from 'crypto';
import { Router } from 'express';
import { handleDbError, isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';
import type { RequestWithAuth } from '../middleware/auth';

export const campaignsRouter = Router();

campaignsRouter.get('/', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('campanhas')
    .select('*')
    .order('criado_em', { ascending: false });

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.json(data);
});

campaignsRouter.get('/:id/participants', async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de campanha inválido' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('participantes')
    .select('*')
    .eq('campanha_id', id)
    .order('entrou_em', { ascending: true });

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.json(data ?? []);
});

campaignsRouter.post('/', async (req: RequestWithAuth, res) => {
  const { nome, descricao, mestre_id, versao_regra } = (req.body ?? {}) as {
    nome?: string;
    descricao?: string;
    mestre_id?: string;
    versao_regra?: '2014' | '2024';
  };

  const resolvedMasterId = req.authUser?.id || mestre_id?.trim() || '';

  if (!nome?.trim() || !resolvedMasterId) {
    res.status(400).json({ error: 'nome e mestre_id são obrigatórios' });
    return;
  }

  if (!isValidUuid(resolvedMasterId)) {
    res.status(400).json({ error: 'mestre_id deve ser um UUID válido' });
    return;
  }

  const codigo_convite = randomUUID().slice(0, 8).toUpperCase();

  const { data, error } = await supabaseAdmin
    .from('campanhas')
    .insert({
      nome: nome.trim(),
      descricao: descricao?.trim() || null,
      mestre_id: resolvedMasterId,
      versao_regra: versao_regra === '2024' ? '2024' : '2014',
      codigo_convite,
    })
    .select()
    .single();

  if (error) {
    handleDbError(res, error);
    return;
  }

  await supabaseAdmin
    .from('participantes')
    .upsert(
      {
        campanha_id: data.id,
        usuario_id: resolvedMasterId,
        papel: 'mestre',
      },
      { onConflict: 'campanha_id,usuario_id' }
    );

  res.status(201).json(data);
});

campaignsRouter.post('/join', async (req: RequestWithAuth, res) => {
  const { codigo_convite, usuario_id } = (req.body ?? {}) as {
    codigo_convite?: string;
    usuario_id?: string;
  };

  const cleanCode = String(codigo_convite ?? '').trim().toUpperCase();
  const resolvedUserId = req.authUser?.id || String(usuario_id ?? '').trim();

  if (!cleanCode || !resolvedUserId) {
    res.status(400).json({ error: 'codigo_convite e usuario_id são obrigatórios' });
    return;
  }

  if (!isValidUuid(resolvedUserId)) {
    res.status(400).json({ error: 'usuario_id deve ser um UUID válido' });
    return;
  }

  const { data: campaign, error: findError } = await supabaseAdmin
    .from('campanhas')
    .select('*')
    .eq('codigo_convite', cleanCode)
    .maybeSingle();

  if (findError) {
    handleDbError(res, findError);
    return;
  }

  if (!campaign) {
    res.status(404).json({ error: 'Nenhuma campanha encontrada com este código de convite' });
    return;
  }

  const papel = campaign.mestre_id === resolvedUserId ? 'mestre' : 'jogador';
  const { data: participant, error: joinError } = await supabaseAdmin
    .from('participantes')
    .upsert(
      {
        campanha_id: campaign.id,
        usuario_id: resolvedUserId,
        papel,
      },
      { onConflict: 'campanha_id,usuario_id' }
    )
    .select()
    .single();

  if (joinError) {
    handleDbError(res, joinError);
    return;
  }

  res.status(200).json({ campaign, participant });
});

campaignsRouter.delete('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');

  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de campanha inválido' });
    return;
  }

  const actorId = req.authUser?.id ?? req.actorId ?? null;
  if (actorId) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('campanhas')
      .select('id, mestre_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }

    if (!existing) {
      res.status(404).json({ error: 'Campanha não encontrada' });
      return;
    }

    if (existing.mestre_id !== actorId) {
      res.status(403).json({ error: 'Apenas o mestre da campanha pode apagá-la' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('campanhas')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Campanha não encontrada' });
    return;
  }

  res.status(204).send();
});
