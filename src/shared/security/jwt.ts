/**
 * src/shared/security/jwt.ts
 *
 * JWT utilities.
 */

import jwt, {
  type JwtPayload,
  type Secret,
  type SignOptions,
} from "jsonwebtoken";

const ACCESS_EXPIRES_IN: SignOptions["expiresIn"] = "15m";
const REFRESH_EXPIRES_IN: SignOptions["expiresIn"] = "30d";

function getEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not configured`);
  }

  return value;
}

const accessSecret: Secret = getEnv("JWT_ACCESS_SECRET");
const refreshSecret: Secret = getEnv("JWT_REFRESH_SECRET");

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  type: "access";
}

export interface RefreshTokenPayload extends JwtPayload {
  sub: string;
  type: "refresh";
}

export function generateAccessToken(
  userId: string,
  email: string
): string {
  return jwt.sign(
    {
      sub: userId,
      email,
      type: "access",
    },
    accessSecret,
    {
      expiresIn: ACCESS_EXPIRES_IN,
    }
  );
}

export function generateRefreshToken(
  userId: string
): string {
  return jwt.sign(
    {
      sub: userId,
      type: "refresh",
    },
    refreshSecret,
    {
      expiresIn: REFRESH_EXPIRES_IN,
    }
  );
}

export function verifyAccessToken(
  token: string
): AccessTokenPayload {
  return jwt.verify(
    token,
    accessSecret
  ) as unknown as AccessTokenPayload;
}

export function verifyRefreshToken(
  token: string
): RefreshTokenPayload {
  return jwt.verify(
    token,
    refreshSecret
  ) as unknown as RefreshTokenPayload;
}
