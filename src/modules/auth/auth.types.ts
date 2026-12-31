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

  gender?: string;
  dateOfBirth?: string;
  address?: string;
  occupation?: string;

  organizationCode: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;

  data: {
    userId: string;
    membershipId: string;
    organizationId: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
  organizationId: string;
}
/**
 * Minimal membership data returned at login.
 *
 * The Flutter app receives ALL active memberships so the user
 * can interact with multiple organizations without re-authenticating.
 */

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number; // seconds
  organizationId: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number; // seconds
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
  data: {
    expiresInSeconds: number;
    resendCooldownSeconds: number;
  };
}

export interface VerifyResetOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyResetOtpResponse {
  resetToken: string;
  expiresInSeconds: number;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}
