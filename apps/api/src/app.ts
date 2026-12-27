import express from 'express';
import healthRouter from './routes/health.js';
import { errorHandler } from './middleware/error-handler.js';
import authRouter from './routes/auth.js';
import postsRouter from './routes/posts.js';
import cookieParser from 'cookie-parser';

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use('/health', healthRouter);
app.use('/auth', authRouter);
app.use('/posts', postsRouter);

// Must be registered after all routes.
app.use(errorHandler);

export default app;
