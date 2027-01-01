import { execFile } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { Worker, type Job } from 'bullmq';
import mongoose from 'mongoose';
import Post, { MediaStatus } from './models/post.js';
import { VIDEO_QUEUE } from './queue-name.js';
import { sharedConfig } from './shared-config.js';
import { s3 } from './storage.js';

const run = promisify(execFile);

const download = async (key: string, file: string) => {
  const object = await s3.send(new GetObjectCommand({ Bucket: sharedConfig.S3_BUCKET, Key: key }));
  // Stream to disk, so a large video is never held in memory.
  await pipeline(object.Body as Readable, createWriteStream(file));
};

const upload = async (file: string, key: string, contentType: string) => {
  await s3.send(
    new PutObjectCommand({
      Bucket: sharedConfig.S3_BUCKET,
      Key: key,
      Body: createReadStream(file),
      ContentLength: (await stat(file)).size,
      ContentType: contentType,
    }),
  );
};

// `-v error` keeps FFmpeg's output small, and `-y` overwrites without asking.
const ffmpeg = (args: string[]) => run('ffmpeg', ['-v', 'error', '-y', ...args]);

const processVideo = async (job: Job<{ postId: string }>) => {
  const post = await Post.findById(job.data.postId);
  const video = post?.media.find((item) => item.type === 'video');
  // The post may have been deleted, or marked failed, after the job was added.
  if (!post || !video || post.status !== MediaStatus.PROCESSING) {
    console.log(`Job ${job.id}: nothing to do`);
    return;
  }

  const dir = await mkdtemp(path.join(tmpdir(), 'video-'));
  try {
    const input = path.join(dir, 'input');
    await download(video.key, input);
    const { stdout } = await run('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      input,
    ]);
    // Take the frame at 1 second, or halfway through a very short video.
    const at = Math.min(1, (Number(stdout) || 0) / 2);

    const thumbnail = path.join(dir, 'thumbnail.jpg');
    await ffmpeg([
      '-ss',
      String(at),
      '-i',
      input,
      '-frames:v',
      '1',
      '-vf',
      "scale='min(640,iw)':-2",
      thumbnail,
    ]);

    const compressed = path.join(dir, 'compressed.mp4');
    await ffmpeg([
      '-i',
      input,
      // At most 720p, never enlarged. H.264 needs even dimensions.
      '-vf',
      "scale=-2:'trunc(min(720,ih)/2)*2'",
      '-c:v',
      'libx264',
      '-crf',
      '28',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-movflags',
      '+faststart',
      compressed,
    ]);

    // Fixed names, so a retry overwrites the files instead of adding more.
    const thumbnailKey = `thumbnails/${post.id}.jpg`;
    const compressedKey = `processed/${post.id}.mp4`;
    await upload(thumbnail, thumbnailKey, 'image/jpeg');
    await upload(compressed, compressedKey, 'video/mp4');

    // Only a post that is still processing is changed. It may have been deleted meanwhile.
    await Post.updateOne(
      { _id: post._id, status: MediaStatus.PROCESSING },
      {
        $set: {
          status: MediaStatus.READY,
          'media.$[video].thumbnailKey': thumbnailKey,
          'media.$[video].compressedKey': compressedKey,
        },
      },
      { arrayFilters: [{ 'video.key': video.key }] },
    );
    console.log(`Job ${job.id}: post ${post.id} is ready`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

// Exit if the database is unreachable, so Docker restarts the worker.
await mongoose.connect(sharedConfig.MONGO_URI);

const worker = new Worker(VIDEO_QUEUE, processVideo, {
  connection: { url: sharedConfig.REDIS_URL },
});
worker.on('ready', () => console.log('Video worker is waiting for jobs'));
// Runs after every failed attempt. The post is marked only when BullMQ has given up on the job.
worker.on('failed', async (job, error) => {
  console.error(`Job ${job?.id} failed, attempt ${job?.attemptsMade}:`, error.message);
  try {
    if (!job || !(await job.isFailed())) return; // it will be retried
    await Post.updateOne(
      { _id: job.data.postId, status: MediaStatus.PROCESSING },
      { status: MediaStatus.FAILED },
    );
    console.error(`Job ${job.id}: post marked as failed`);
  } catch (updateError) {
    console.error(`Job ${job?.id}: could not mark the post as failed:`, updateError);
  }
});
worker.on('error', (error) => console.error('Video worker error:', error.message));

// On `docker compose stop`, finish the current job before leaving.
process.once('SIGTERM', async () => {
  await worker.close();
  await mongoose.disconnect();
  process.exit(0);
});
