/**
 * src/types/express.d.ts
 *
 * Express request type extensions.
 */

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
    }

    interface Request {
      user?: User;
    }
  }
}

export {};
