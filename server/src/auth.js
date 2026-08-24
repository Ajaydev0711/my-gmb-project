import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { db } from './db.js';

export function signToken(user) {
  return jwt.sign({ uid: user.id, role: user.role }, config.jwtSecret, { expiresIn: '30d' });
}

export function verifyToken(token) {
  try { return jwt.verify(token, config.jwtSecret); } catch { return null; }
}

// Attach req.user from Bearer token (if present). Does not block.
export function attachUser(req, _res, next) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : req.query.token;
  const payload = t && verifyToken(t);
  req.user = payload ? db.getUser(payload.uid) : null;
  next();
}

// Require any authenticated user.
export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
  if (req.user.status === 'suspended') return res.status(403).json({ error: 'Account suspended. Contact your administrator.' });
  next();
}

// Require admin role.
export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  next();
}
