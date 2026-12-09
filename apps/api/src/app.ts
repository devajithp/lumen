import express from 'express';
import healthRouter from './routes/health.js';
import { errorHandler } from './middleware/error-handler.js';

const app = express();

app.use(express.json());

app.use('/health', healthRouter);

// Must be registered after all routes.
app.use(errorHandler);

export default app;
