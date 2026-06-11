import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../env.js';
import { HttpError } from './error.js';

export type Role = 'admin' | 'comercial';
export interface AuthUser { id: string; email: string; rol: Role; nombre: string }

declare module 'express-serve-static-core' {
  interface Request { user?: AuthUser }
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, env.JWT_SECRET, { expiresIn: '7d' });
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const hdr = req.headers.authorization;
  let token: string | undefined;
  if (hdr?.startsWith('Bearer ')) token = hdr.slice(7);
  else if (typeof req.query._t === 'string') token = req.query._t; // for PDF links in browser
  if (!token) return next(new HttpError(401, 'NoToken'));
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    req.user = payload;
    next();
  } catch {
    next(new HttpError(401, 'InvalidToken'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, 'NoAuth'));
    if (!roles.includes(req.user.rol)) return next(new HttpError(403, 'Forbidden'));
    next();
  };
}
