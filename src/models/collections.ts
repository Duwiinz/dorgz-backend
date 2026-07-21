/**
 * src/models/collections.ts
 *
 * Firestore collection name constants.
 *
 * Centralising collection names prevents typos and makes renaming trivial.
 * Every service imports from here — never hardcodes collection strings inline.
 */

export const Collections = {
  ORGANIZATIONS: "organizations",
  SUBSCRIPTIONS: "subscriptions",
  PAYMENTS: "payments",
  USERS: "users",
} as const;

export type CollectionName = (typeof Collections)[keyof typeof Collections];
