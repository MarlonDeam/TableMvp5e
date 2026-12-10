import type { Response } from 'express';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

interface DbErrorLike {
  code?: string;
  message: string;
}

export function handleDbError(
  res: Response,
  error: DbErrorLike,
  notFoundMessage = 'Registro não encontrado'
): void {
  if (error.code === 'PGRST116') {
    res.status(404).json({ error: notFoundMessage });
    return;
  }
  if (error.code === '42P01' || error.code === 'PGRST205' || error.code === '42703') {
    res.status(503).json({
      error: `Estrutura do banco desatualizada (${error.message}). Execute as migrations SQL em database/migrations.`,
    });
    return;
  }
  if (error.code === '22P02' || error.code === '23503' || error.code === '23514') {
    res.status(400).json({ error: error.message });
    return;
  }
  if (error.code === '23505') {
    res.status(409).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: error.message });
}
