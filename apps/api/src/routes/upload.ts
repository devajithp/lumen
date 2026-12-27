import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import zod from 'zod';
import { authenticate } from '../middleware/authenticate.js';
import { config } from '../config.js';
import { s3 } from '../storage.js';

const uploadRouter = Router();

const MB = 1024 * 1024;

// Allowed MIME types. `kind` is the media type the Post model stores.
const ALLOWED_TYPES = {
  'image/jpeg': { kind: 'image', ext: 'jpg', maxSize: 10 * MB },
  'image/png': { kind: 'image', ext: 'png', maxSize: 10 * MB },
  'image/webp': { kind: 'image', ext: 'webp', maxSize: 10 * MB },
  'video/mp4': { kind: 'video', ext: 'mp4', maxSize: 100 * MB },
  'video/webm': { kind: 'video', ext: 'webm', maxSize: 100 * MB },
} as const;

type AllowedType = keyof typeof ALLOWED_TYPES;

const signBodySchema = zod.object({
  contentType: zod.enum(Object.keys(ALLOWED_TYPES) as [AllowedType, ...AllowedType[]]),
  size: zod.number().int().positive(),
});

const URL_LIFETIME_SECONDS = 120;

// The client sends the file's type and size. We check them, choose the storage key ourselves,
// and return a short-lived URL the browser can PUT the file to.
uploadRouter.post('/sign', authenticate, async (req, res) => {
  const parsed = signBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: 'Invalid file type or size', details: zod.flattenError(parsed.error) });
    return;
  }

  const { contentType, size } = parsed.data;
  const rule = ALLOWED_TYPES[contentType];
  if (size > rule.maxSize) {
    res
      .status(413)
      .json({ error: `File too large. Maximum for ${rule.kind} is ${rule.maxSize / MB} MB` });
    return;
  }

  // Never use the client's file name: it could overwrite another file or contain "../".
  const key = `uploads/${req.user!.id}/${randomUUID()}.${rule.ext}`;

  // Content type and length are part of the signature, so storage rejects any other upload.
  const command = new PutObjectCommand({
    Bucket: config.S3_BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });

  try {
    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: URL_LIFETIME_SECONDS,
      signableHeaders: new Set(['content-type', 'content-length']),
    });
    res.status(200).json({ uploadUrl, key, type: rule.kind });
  } catch (error) {
    console.error('Error generating signed URL:', error);
    res.status(500).json({ error: 'Failed to generate signed URL' });
  }
});

export default uploadRouter;
