import { parseEnv, sharedEnvSchema } from './env.js';

// For code that runs in both the API and the worker.
export const sharedConfig = parseEnv(sharedEnvSchema);
