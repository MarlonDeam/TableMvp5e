import type { NextFunction, Request, Response } from 'express';
import { isValidUuid } from '../lib/httpErrors';
import { supabaseAdmin } from '../lib/supabase';

export interface AuthUserInfo {
  id: string;
  email?: string;
}

export interface RequestWithAuth extends Request {
  authUser?: AuthUserInfo | null;
  actorId?: string | null;
}

export async function attachUser(
  req: RequestWithAuth,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.header('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data.user) {
        req.authUser = { id: data.user.id, email: data.user.email };
        req.actorId = data.user.id;
        next();
        return;
      }
    }
  }

  const allowGuest = process.env.ALLOW_GUEST_MODE !== 'false';
  const guestHeader = allowGuest ? req.header('x-guest-id') : undefined;
  if (guestHeader && isValidUuid(guestHeader)) {
    req.actorId = guestHeader.trim();
  } else {
    req.actorId = null;
  }
  req.authUser = null;
  next();
}
