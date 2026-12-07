import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { findUserById } from './store.ts';

const SESSION_SECRET = (() => {
  const configuredSecret = process.env.SESSION_SECRET?.trim();
  if (!configuredSecret && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured in production.');
  }
  return configuredSecret || crypto.randomBytes(32).toString('hex');
})();

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function signToken(userId: string, ttlMs = 1000 * 60 * 60 * 24 * 7): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + ttlMs }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  void findUserById(userId)
    .then((user) => {
      if (!user) {
        res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
        return;
      }
      req.userId = userId;
      next();
    })
    .catch(next);
}
