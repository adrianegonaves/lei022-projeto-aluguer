import jwt from 'jsonwebtoken';
import { AppError } from '../utils/problem.js';

function extractUser(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;

  const token = header.slice(7);
  const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  return { id: Number(payload.sub), role: payload.role };
}

export function requireAuth(req, res, next) {
  try {
    const user = extractUser(req);
    if (!user) return next(new AppError(401, 'Token de autenticação em falta.'));
    req.user = user;
    next();
  } catch {
    next(new AppError(401, 'Token inválido ou expirado.'));
  }
}

export function optionalAuth(req, res, next) {
  try {
    req.user = extractUser(req);
  } catch {
    req.user = null;
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new AppError(401, 'Token de autenticação em falta.'));
  if (req.user.role !== 'ADMIN') {
    return next(new AppError(403, 'Acesso reservado a administradores.'));
  }
  next();
}