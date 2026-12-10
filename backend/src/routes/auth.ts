import { Router } from 'express';
import type { RequestWithAuth } from '../middleware/auth';

export const authRouter = Router();

authRouter.get('/config', (_req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? '',
  });
});

authRouter.get('/me', (req: RequestWithAuth, res) => {
  res.json({ user: req.authUser ?? null });
});
