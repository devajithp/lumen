// Adds `req.user` to Express's Request type. It is set by the authenticate middleware.
declare global {
  namespace Express {
    interface Request {
      user?: { id: string };
    }
  }
}

// Makes this file a module, which `declare global` requires.
export {};
