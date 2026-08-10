/**
 * src/modules/auth/auth.types.ts
 *
 * Authentication domain types.
 */

export enum LoginProvider {
  EMAIL = "email",
  GOOGLE = "google",
  APPLE = "apple",
  MICROSOFT = "microsoft",
}

export interface RegisterRequest {
  firstName: string;

  lastName: string;

  email: string;

  phoneNumber: string;

  password: string;

  organizationCode: string;

  additionalInformation?: Record<string, unknown>;
}

export interface RegisterResponse {
  success: boolean;

  message: string;
}

export interface LoginRequest {
  email: string;

  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number; // seconds
}
