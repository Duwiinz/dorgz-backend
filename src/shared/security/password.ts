/**
 * src/shared/security/password.ts
 *
 * Password hashing and verification utilities.
 */

import argon2 from "argon2";

/**
 * Hashes a plain text password.
 */
export async function hashPassword(
  password: string
): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 2 ** 16, // 64 MB
    timeCost: 3,
    parallelism: 1,
  });
}

/**
 * Verifies a password against a hash.
 */
export async function verifyPassword(
  hash: string,
  password: string
): Promise<boolean> {
  return argon2.verify(hash, password);
}
