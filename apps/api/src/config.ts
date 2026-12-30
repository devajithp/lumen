import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().startsWith('mongodb'),
  ACCESS_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  // Object storage (MinIO locally, S3 or R2 in staging).
  // S3_ENDPOINT must be reachable from the browser, because it ends up in the signed URL.
  S3_REGION: z.string().min(2),
  S3_ENDPOINT: z.string().url(),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  // Job queue for the video worker.
  REDIS_URL: z.string().startsWith('redis').default('redis://localhost:6379'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:');
  console.error(z.prettifyError(result.error));
  process.exit(1);
}

export const config = result.data;
