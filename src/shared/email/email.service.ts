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
}

export const emailService = new EmailService();
