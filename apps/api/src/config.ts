import { z } from 'zod';
import { parseEnv, sharedEnvSchema } from './env.js';

// Settings of the API. The worker does not load this, so it never needs the token secrets.
export const config = parseEnv(
  sharedEnvSchema.extend({
    PORT: z.coerce.number().int().positive().default(4000),
    ACCESS_TOKEN_SECRET: z.string().min(32),
    REFRESH_TOKEN_SECRET: z.string().min(32),
  }),
);
