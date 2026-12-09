import type { ErrorRequestHandler } from 'express';

// Express recognises an error handler by its four parameters, so `_next`
// must stay in the signature even though it is unused.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
