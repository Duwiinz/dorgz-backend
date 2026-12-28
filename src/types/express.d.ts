/**
 * src/types/express.d.ts
 *
 * Express request type extensions.
 */

import type { Membership } from "../modules/memberships/membership.types";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
    }

    interface Request {
      user?: User;
      membership?: Membership;
    }
  }
}

export {};
