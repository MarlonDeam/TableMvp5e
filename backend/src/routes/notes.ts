import { Router } from 'express';
import { isCampaignMaster } from '../lib/authz';
import { handleDbError, isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';
import type { RequestWithAuth } from '../middleware/auth';

export const notesRouter = Router();

notesRouter.get('/', async (req: RequestWithAuth, res) => {
  const rawCampaignId = req.query.campaignId ?? req.query.campanha_id;
  const campaignId = typeof rawCampaignId === 'string' ? rawCampaignId.trim() : '';

  if (campaignId && !isValidUuid(campaignId)) {
    res.status(400).json({ error: 'campaignId inválido' });
    return;
  }

  let query = supabaseAdmin
    .from('notas_campanha')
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

  const rows = data ?? [];
  const viewerId = req.authUser?.id ?? req.actorId ?? null;
  if (!viewerId) {
    res.json(rows.filter((note) => note.visibilidade !== 'mestre'));
    return;
  }

  const masterCache = new Map<string, boolean>();
  const filtered = [];

  for (const note of rows) {
    if (note.visibilidade !== 'mestre') {
      filtered.push(note);
      continue;
    }
    let isMaster = masterCache.get(note.campanha_id);
    if (isMaster === undefined) {
      isMaster = await isCampaignMaster(note.campanha_id, viewerId);
      masterCache.set(note.campanha_id, isMaster);
    }
    if (isMaster || note.autor_id === viewerId) {
      filtered.push(note);
    }
  }

  res.json(filtered);
});

notesRouter.post('/', async (req: RequestWithAuth, res) => {
  const body = (req.body ?? {}) as {
    campanha_id?: string;
    autor_id?: string;
    titulo?: string;
    conteudo?: string;
    visibilidade?: 'publica' | 'mestre';
  };

  const resolvedAuthorId = req.authUser?.id || body.autor_id?.trim() || '';
  if (!body.campanha_id?.trim() || !resolvedAuthorId || !body.titulo?.trim()) {
    res.status(400).json({ error: 'campanha_id, autor_id e titulo são obrigatórios' });
    return;
  }

  if (!isValidUuid(body.campanha_id) || !isValidUuid(resolvedAuthorId)) {
    res.status(400).json({ error: 'campanha_id e autor_id devem ser UUIDs válidos' });
    return;
  }

  const visibilidade = body.visibilidade === 'mestre' ? 'mestre' : 'publica';
  if (req.authUser && visibilidade === 'mestre') {
    const isMaster = await isCampaignMaster(body.campanha_id.trim(), req.authUser.id);
    if (!isMaster) {
      res.status(403).json({ error: 'Apenas o mestre pode criar notas secretas do mestre' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('notas_campanha')
    .insert({
      campanha_id: body.campanha_id.trim(),
      autor_id: resolvedAuthorId,
      titulo: body.titulo.trim(),
      conteudo: String(body.conteudo ?? ''),
      visibilidade,
    })
    .select()
    .single();

  if (error) {
    handleDbError(res, error);
    return;
  }

  res.status(201).json(data);
});

notesRouter.patch('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de nota inválido' });
    return;
  }

  if (req.authUser) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('notas_campanha')
      .select('id, campanha_id, autor_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Nota não encontrada' });
      return;
    }
    const isMaster = await isCampaignMaster(existing.campanha_id, req.authUser.id);
    if (existing.autor_id !== req.authUser.id && !isMaster) {
      res.status(403).json({ error: 'Sem permissão para editar esta nota' });
      return;
    }
  }

  const body = (req.body ?? {}) as {
    titulo?: string;
    conteudo?: string;
    visibilidade?: 'publica' | 'mestre';
  };

  const patch: Record<string, any> = {
    atualizado_em: new Date().toISOString(),
  };

  if (body.titulo !== undefined) {
    if (!body.titulo.trim()) {
      res.status(400).json({ error: 'titulo não pode ser vazio' });
      return;
    }
    patch.titulo = body.titulo.trim();
  }
  if (body.conteudo !== undefined) {
    patch.conteudo = String(body.conteudo);
  }
  if (body.visibilidade !== undefined) {
    patch.visibilidade = body.visibilidade === 'mestre' ? 'mestre' : 'publica';
  }

  const { data, error } = await supabaseAdmin
    .from('notas_campanha')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Nota não encontrada' });
    return;
  }

  res.json(data);
});

notesRouter.delete('/:id', async (req: RequestWithAuth, res) => {
  const id = String(req.params.id ?? '');
  if (!isValidUuid(id)) {
    res.status(400).json({ error: 'ID de nota inválido' });
    return;
  }

  if (req.authUser) {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('notas_campanha')
      .select('id, campanha_id, autor_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      handleDbError(res, fetchError);
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Nota não encontrada' });
      return;
    }
    const isMaster = await isCampaignMaster(existing.campanha_id, req.authUser.id);
    if (existing.autor_id !== req.authUser.id && !isMaster) {
      res.status(403).json({ error: 'Sem permissão para apagar esta nota' });
      return;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('notas_campanha')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    handleDbError(res, error);
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Nota não encontrada' });
    return;
  }

  res.status(204).send();
});
