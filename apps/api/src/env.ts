import 'dotenv/config';
import { z } from 'zod';

// Settings that both the API and the video worker need.
export const sharedEnvSchema = z.object({
  MONGO_URI: z.string().startsWith('mongodb'),
  // Job queue for the video worker.
  REDIS_URL: z.string().startsWith('redis').default('redis://localhost:6379'),
  // Object storage (MinIO locally, S3 or R2 in staging).
  // For the API, S3_ENDPOINT must be reachable from the browser, because it ends up in signed URLs.
  S3_REGION: z.string().min(2),
  S3_ENDPOINT: z.string().url(),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
});

// Stops the process with a readable message when a setting is missing or wrong.
export const parseEnv = <T extends z.ZodType>(schema: T): z.infer<T> => {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:');
    console.error(z.prettifyError(result.error));
    process.exit(1);
  }
  return result.data;
};
