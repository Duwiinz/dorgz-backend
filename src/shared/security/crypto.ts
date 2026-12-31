/**
 * src/shared/security/crypto.ts
 *
 * Cryptographic helpers.
 */

import crypto from "node:crypto";

/**
 * Hashes a token using SHA-256.
 */
export function hashToken(token: string): string {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

/**
 * Generates a cryptographically secure random token.
 */
export function generateRandomToken(
  bytes = 32
): string {
  return crypto.randomBytes(bytes).toString("hex");
}

/**
 * Generates a short secure verification code.
 */
export function generateVerificationCode(
  length = 6
): string {
  const digits = "0123456789";
  let code = "";

  for (let i = 0; i < length; i++) {
    const index = crypto.randomInt(0, digits.length);
    code += digits[index];
  }

  return code;
}

/**
 * Computes an HMAC-SHA256 hex digest using the provided secret.
 */
export function hmacHash(
  value: string,
  secret: string
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

/**
 * Compares two hex digests in constant time to prevent timing attacks.
 */
export function timingSafeEqualHex(
  a: string,
  b: string
): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");

  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}
