import { Queue } from 'bullmq';
import { config } from './config.js';

// The worker must listen on this same name.
export const VIDEO_QUEUE = 'video';

export const videoQueue = new Queue(VIDEO_QUEUE, {
  // Do not hold commands in memory while disconnected.
  connection: { url: config.REDIS_URL, enableOfflineQueue: false },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    // Keep only recent finished jobs, so Redis does not fill up.
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

videoQueue.on('error', (error) => console.error('Video queue error:', error.message));

const ADD_TIMEOUT_MS = 3000;

// The job carries only the id. The worker reads the rest from the database.
// BullMQ waits for a connection before adding, so give up after a few seconds
// instead of leaving the request hanging while Redis is down.
export const addVideoJob = async (postId: string) => {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Redis did not respond in time')), ADD_TIMEOUT_MS);
  });
  try {
    await Promise.race([videoQueue.add('thumbnail', { postId }, { jobId: postId }), timeout]);
  } finally {
    clearTimeout(timer);
  }
};
