import express from 'express';
import argon from 'argon2';
import User from '../models/user.js';
import zod from 'zod';
import rateLimit from 'express-rate-limit';

const authRouter = express.Router();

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
  res.status(200).json({ message: 'Login successful' });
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

export default authRouter;
