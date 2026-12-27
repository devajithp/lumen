import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { verifyAccessToken } from '../helpers/token-helpers.js';

// Protects a route. Expects "Authorization: Bearer <access token>".
// 401 means "we do not know who you are". 403 is for "we know you, but not allowed",
// which belongs in ownership checks, not here.
export const authenticate: RequestHandler = (req, res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const { userId } = verifyAccessToken(token);
    req.user = { id: userId };
    next();
  } catch (err) {
    // A distinct code lets the client tell "refresh and retry" from "log in again".
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired', code: 'token_expired' });
      return;
    }
    res.status(401).json({ error: 'Invalid token' });
  }
};
