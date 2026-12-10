import { Router } from 'express';
import { isCampaignMaster } from '../lib/authz';
import { handleDbError, isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';
import type { RequestWithAuth } from '../middleware/auth';

export const scenesRouter = Router();

scenesRouter.get('/', async (req, res) => {
  const rawCampaignId = req.query.campaignId ?? req.query.campanha_id;
  const campaignId = typeof rawCampaignId === 'string' ? rawCampaignId.trim() : '';

  if (campaignId && !isValidUuid(campaignId)) {
    res.status(400).json({ error: 'campaignId inválido' });
    return;
  }

  let query = supabaseAdmin
    .from('cenas_mapa')
    .select('*')
    .order('atualizado_em', { ascending: false });

  if (campaignId) {
    query = query.eq('campanha_id', campaignId);
  }

  const { data, error } = await query;

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.json(data ?? []);
});

scenesRouter.post('/', async (req: RequestWithAuth, res) => {
  const body = (req.body ?? {}) as {
    campanha_id?: string;
    nome?: string;
    mapa_url?: string | null;
    estado?: Record<string, any>;
  };

  if (!body.campanha_id?.trim() || !body.nome?.trim()) {
    res.status(400).json({ error: 'campanha_id e nome são obrigatórios' });
    return;
  }

  if (!isValidUuid(body.campanha_id)) {
    res.status(400).json({ error: 'campanha_id inválido' });
    return;
  }

  if (req.authUser) {
    const isMaster = await isCampaignMaster(body.campanha_id.trim(), req.authUser.id);
    if (!isMaster) {
      res.status(403).json({ error: 'Apenas o mestre da campanha pode criar cenas' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('cenas_mapa')
    .insert({
      campanha_id: body.campanha_id.trim(),
      nome: body.nome.trim(),
      mapa_url: body.mapa_url?.trim() || null,
      estado: body.estado && typeof body.estado === 'object' ? body.estado : {},
    })
    .select()
    .single();

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.status(201).json(data);
});

scenesRouter.patch('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de cena inválido' });
    return;
  }

  if (req.authUser) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('cenas_mapa')
      .select('id, campanha_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Cena não encontrada' });
      return;
    }
    const isMaster = await isCampaignMaster(existing.campanha_id, req.authUser.id);
    if (!isMaster) {
      res.status(403).json({ error: 'Apenas o mestre pode editar cenas da campanha' });
      return;
    }
  }

  const body = (req.body ?? {}) as {
    nome?: string;
    mapa_url?: string | null;
    estado?: Record<string, any>;
  };

  const patch: Record<string, any> = {
    atualizado_em: new Date().toISOString(),
  };

  if (body.nome !== undefined) {
    if (!body.nome.trim()) {
      res.status(400).json({ error: 'nome não pode ser vazio' });
      return;
    }
    patch.nome = body.nome.trim();
  }
  if (body.mapa_url !== undefined) {
    patch.mapa_url = body.mapa_url?.trim() || null;
  }
  if (body.estado && typeof body.estado === 'object') {
    patch.estado = body.estado;
  }

  const { data, error } = await supabaseAdmin
    .from('cenas_mapa')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Cena não encontrada' });
    return;
  }

  res.json(data);
});

scenesRouter.delete('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de cena inválido' });
    return;
  }

  if (req.authUser) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('cenas_mapa')
      .select('id, campanha_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Cena não encontrada' });
      return;
    }
    const isMaster = await isCampaignMaster(existing.campanha_id, req.authUser.id);
    if (!isMaster) {
      res.status(403).json({ error: 'Apenas o mestre pode apagar cenas da campanha' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('cenas_mapa')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Cena não encontrada' });
    return;
  }

  res.status(204).send();
});
