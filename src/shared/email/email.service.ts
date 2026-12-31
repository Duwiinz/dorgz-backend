/**
 * src/shared/email/email.service.ts
 *
 * Handles transactional emails through Resend.
 */

import { Resend } from "resend";

import { config } from "../../config/env";

class EmailService {
  private readonly resend: Resend;

  constructor() {
    this.resend = new Resend(config.resend.apiKey);
  }

  async sendVerificationEmail(
    email: string,
    token: string
  ): Promise<void> {
    const verificationUrl =
      `${config.appBaseUrl}/api/v1/auth/verify-email?token=${token}`;

    await this.resend.emails.send({
      from: config.resend.fromEmail,
      to: email,
      subject: "Verify your D'Orgz email address",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Welcome to D'Orgz</h2>

          <p>
            Please verify your email address to complete your
            D'Orgz account registration.
          </p>

          <p>
            <a
              href="${verificationUrl}"
              style="
                display: inline-block;
                padding: 12px 20px;
                background: #2962FF;
                color: #ffffff;
                text-decoration: none;
                border-radius: 6px;
              "
            >
              Verify Email
            </a>
          </p>

          <p>
            This verification link will expire in 30 minutes.
          </p>

          <p>
            If you did not create a D'Orgz account, you can ignore
            this email.
          </p>

          <p>
            — D'Orgz
          </p>
        </div>
      `,
    });
  }

  async sendPasswordResetOtpEmail(
    email: string,
    otp: string,
    expiresInMinutes = 10
  ): Promise<void> {
    await this.resend.emails.send({
      from: config.resend.fromEmail,
      to: email,
      subject: "Your D'Orgz password reset code",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
          <h2>Reset your D'Orgz password</h2>

          <p>
            Use the 6-digit verification code below to reset your password:
          </p>

          <p
            style="
              font-size: 32px;
              font-weight: bold;
              letter-spacing: 8px;
              background: #f3f4f6;
              display: inline-block;
              padding: 12px 24px;
              border-radius: 8px;
              color: #111827;
            "
          >
            ${otp}
          </p>

          <p>
            This code will expire in ${expiresInMinutes} minutes.
          </p>

          <p>
            If you did not request a password reset, you can safely ignore
            this email. Your password will remain unchanged.
          </p>

          <p>
            — D'Orgz
          </p>
        </div>
      `,
    });
  }
}

export const emailService = new EmailService();
