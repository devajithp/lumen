import mongoose from 'mongoose';

export enum MediaStatus {
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
}

// One uploaded file. `key` is its path in object storage (KAN-36), not a URL.
const mediaSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['image', 'video', 'audio'], required: true },
    key: { type: String, required: true },
    width: Number,
    height: Number,
    // Set by the video worker.
    thumbnailKey: String,
    // The smaller MP4 for playback. `key` stays the original.
    compressedKey: String,
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    caption: { type: String, trim: true, maxlength: 2200, default: '' },
    media: { type: [mediaSchema], default: [] },
    // Stored on the post so the feed does not have to count likes and comments on every read.
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    // Only video posts start as `processing`. The default also covers posts saved before this field.
    status: {
      type: String,
      enum: Object.values(MediaStatus),
      default: MediaStatus.READY,
      required: true,
    },
  },
  { timestamps: true },
);

// A user's posts, newest first.
postSchema.index({ author: 1, createdAt: -1 });
// The feed, newest first.
postSchema.index({ createdAt: -1 });

const Post = mongoose.model('Post', postSchema);

export default Post;
