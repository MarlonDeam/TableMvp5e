import { supabaseAdmin } from './supabase';

export async function getCampaignMasterId(
  campaignId: string
): Promise<{ masterId: string | null; error?: { code?: string; message: string } }> {
  const { data, error } = await supabaseAdmin
    .from('campanhas')
    .select('mestre_id')
    .eq('id', campaignId)
    .maybeSingle();

  if (error) return { masterId: null, error };
  return { masterId: data?.mestre_id ?? null };
}

export async function isCampaignMaster(campaignId: string, userId: string): Promise<boolean> {
  const { masterId } = await getCampaignMasterId(campaignId);
  return Boolean(masterId && masterId === userId);
}

export async function isCampaignParticipant(campaignId: string, userId: string): Promise<boolean> {
  if (await isCampaignMaster(campaignId, userId)) return true;

  const { data, error } = await supabaseAdmin
    .from('participantes')
    .select('id')
    .eq('campanha_id', campaignId)
    .eq('usuario_id', userId)
    .maybeSingle();

  return !error && Boolean(data);
}

export async function canModifyCharacter(
  character: { campanha_id: string; jogador_id: string },
  userId: string
): Promise<boolean> {
  if (character.jogador_id === userId) return true;
  return isCampaignMaster(character.campanha_id, userId);
}
