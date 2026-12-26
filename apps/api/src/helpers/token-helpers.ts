import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

type AccessPayload = { userId: string };
type RefreshPayload = { userId: string; sid: string };

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL = '7d';
export const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const createAccessToken = (payload: AccessPayload) => {
  return jwt.sign(payload, config.ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
};

// jwtid makes every refresh token unique, even for the same user in the same second.
const createRefreshToken = (payload: RefreshPayload) => {
  return jwt.sign(payload, config.REFRESH_TOKEN_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL,
    jwtid: crypto.randomUUID(),
  });
};

const verifyAccessToken = (token: string): AccessPayload => {
  const decoded = jwt.verify(token, config.ACCESS_TOKEN_SECRET);
  if (typeof decoded === 'string' || typeof decoded.userId !== 'string') {
    throw new Error('Invalid access token payload');
  }
  return { userId: decoded.userId };
};

const verifyRefreshToken = (token: string): RefreshPayload => {
  const decoded = jwt.verify(token, config.REFRESH_TOKEN_SECRET);
  if (
    typeof decoded === 'string' ||
    typeof decoded.userId !== 'string' ||
    typeof decoded.sid !== 'string'
  ) {
    throw new Error('Invalid refresh token payload');
  }
  return { userId: decoded.userId, sid: decoded.sid };
};

// A fast hash is enough here: a refresh token is long and random, unlike a password.
const hashToken = (token: string) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export { createAccessToken, createRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken };
