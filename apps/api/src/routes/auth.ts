import express from 'express';
import argon from 'argon2';
import User from '../models/user.js';
import zod from 'zod';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import {
  REFRESH_TOKEN_MAX_AGE_MS,
  createAccessToken,
  createRefreshToken,
  hashToken,
  verifyRefreshToken,
} from '../helpers/token-helpers.js';
import Session from '../models/session.js';

const authRouter = express.Router();

// The refresh token lives only in this cookie, which JavaScript cannot read.
// path: '/auth' means the browser sends it only to the auth routes.
const REFRESH_COOKIE = 'refreshToken';
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/auth',
};

// Limit login attempts only, so people can still register and use other routes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // each IP may try 5 times per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, try again later' },
});

const registerSchema = zod.object({
  username: zod.string().min(2).max(100),
  email: zod.email(),
  password: zod.string().min(6).max(100),
  avatar: zod.string().optional(),
});

const loginSchema = zod.object({
  email: zod.email(),
  password: zod.string().min(6).max(100),
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }
  const { email, password } = result.data;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }
  const isValid = await argon.verify(user.password, password);
  if (!isValid) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }
  const userId = user._id.toString();
  // Create the id first so the refresh token can carry it (sid), then save the hash.
  const sessionId = new mongoose.Types.ObjectId();
  const refreshToken = createRefreshToken({ userId, sid: sessionId.toString() });
  await Session.create({
    _id: sessionId,
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });
  // The access token goes in the body only. The client keeps it in memory.
  res.status(200).json({ message: 'Login successful', accessToken: createAccessToken({ userId }) });
});

authRouter.post('/register', async (req, res) => {
  // Validate input using Zod schema
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues });
  }
  const { username, email, password, avatar } = result.data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({ error: 'Email already in use' });
  }
  const hashedPassword = await argon.hash(password);
  const newUser = new User({
    username,
    email,
    password: hashedPassword,
    avatar: avatar || '',
  });
  const createdUser = await newUser.save();
  if (!createdUser) {
    return res.status(500).json({ error: 'Failed to create user' });
  }
  res.status(201).json({
    message: 'User registered successfully',
    user: {
      username: createdUser.username,
      email: createdUser.email,
      avatar: createdUser.avatar,
    },
  });
});

authRouter.post('/refresh', async (req, res) => {
  const oldToken = req.cookies[REFRESH_COOKIE];
  if (!oldToken) {
    return res.status(401).json({ error: 'Refresh token missing' });
  }
  let payload;
  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }

  // Rotate: swap the stored hash only if it still matches the token that was sent.
  // One atomic update, so two requests with the same token cannot both succeed.
  const newToken = createRefreshToken({ userId: payload.userId, sid: payload.sid });
  const session = await Session.findOneAndUpdate(
    { _id: payload.sid, tokenHash: hashToken(oldToken) },
    { tokenHash: hashToken(newToken), expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS) },
  );
  if (!session) {
    // The session is gone, or this token was already rotated away: it is being reused.
    // Revoke the whole session so a stolen copy stops working too.
    await Session.deleteOne({ _id: payload.sid });
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
    return res.status(401).json({ error: 'Session is no longer valid' });
  }

  res.cookie(REFRESH_COOKIE, newToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });
  res.status(200).json({ accessToken: createAccessToken({ userId: payload.userId }) });
});

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (token) {
    try {
      const { sid } = verifyRefreshToken(token);
      await Session.deleteOne({ _id: sid });
    } catch {
      // Expired or invalid token: there is no live session to revoke.
    }
  }
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
  res.status(204).send();
});

export default authRouter;
