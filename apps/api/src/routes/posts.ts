import express from 'express';
import zod from 'zod';
import Post from '../models/post.js';
import { authenticate } from '../middleware/authenticate.js';

const postsRouter = express.Router();

// A malformed id would make Mongoose throw a CastError (a 500), so check it first.
const idParamsSchema = zod.object({
  id: zod.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid post id'),
});

// Only the caption can be set or changed. Zod drops every other field,
// so a client cannot send author or likeCount. Media is attached in KAN-36.
const captionSchema = zod.object({
  caption: zod.string().trim().min(1).max(2200),
});

const toPost = (post: InstanceType<typeof Post>) => ({
  id: post.id,
  author: post.author.toString(),
  caption: post.caption,
  media: post.media,
  likeCount: post.likeCount,
  commentCount: post.commentCount,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

postsRouter.post('/', authenticate, async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const body = captionSchema.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error.issues });
  }

  // The author always comes from the verified token, never from the request body.
  const post = await Post.create({ author: userId, caption: body.data.caption });
  res.status(201).json({ post: toPost(post) });
});

postsRouter.get('/:id', async (req, res) => {
  const params = idParamsSchema.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: params.error.issues });
  }
  const post = await Post.findById(params.data.id);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  res.status(200).json({ post: toPost(post) });
});

postsRouter.patch('/:id', authenticate, async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const params = idParamsSchema.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: params.error.issues });
  }
  const body = captionSchema.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: body.error.issues });
  }

  const post = await Post.findById(params.data.id);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  // 403, not 401: we know who you are, and this is not your post.
  if (post.author.toString() !== userId) {
    return res.status(403).json({ error: 'You can only edit your own posts' });
  }

  post.caption = body.data.caption;
  await post.save();
  res.status(200).json({ post: toPost(post) });
});

postsRouter.delete('/:id', authenticate, async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const params = idParamsSchema.safeParse(req.params);
  if (!params.success) {
    return res.status(400).json({ error: params.error.issues });
  }

  const post = await Post.findById(params.data.id);
  if (!post) {
    return res.status(404).json({ error: 'Post not found' });
  }
  if (post.author.toString() !== userId) {
    return res.status(403).json({ error: 'You can only delete your own posts' });
  }

  // Hard delete. When media exists (KAN-36), the files in storage must be removed here too.
  await post.deleteOne();
  res.status(204).send();
});

export default postsRouter;
