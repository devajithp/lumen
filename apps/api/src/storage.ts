import { S3Client } from '@aws-sdk/client-s3';
import { sharedConfig } from './shared-config.js';

// One client for the whole app. It only holds config, so it is safe to share.
export const s3 = new S3Client({
  region: sharedConfig.S3_REGION,
  endpoint: sharedConfig.S3_ENDPOINT,
  credentials: {
    accessKeyId: sharedConfig.S3_ACCESS_KEY,
    secretAccessKey: sharedConfig.S3_SECRET_KEY,
  },
  // MinIO needs http://host/bucket/key, not http://bucket.host/key.
  forcePathStyle: true,
  // Newer SDK versions put a checksum of an empty body in presigned URLs, which fails real uploads.
  requestChecksumCalculation: 'WHEN_REQUIRED',
});
