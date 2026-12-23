import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { EmailProvider } from '../../application/ports/email-provider.port';

const TEST_RECIPIENT = 'hoangcoder24@gmail.com';

@Injectable()
export class ResendEmailProvider implements EmailProvider {
  private readonly resend?: Resend;
  private readonly from: string;
  private readonly frontendUrl: string;
  private readonly localOutboxPath?: string;

  constructor(private readonly configService: ConfigService) {
    const outbox = this.configService.get<string>('E2E_LOCAL_EMAIL_OUTBOX');
    if (outbox && this.configService.get<string>('APP_ENV') === 'development') {
      this.localOutboxPath = resolve(outbox);
      this.from = '';
      this.frontendUrl = '';
      return;
    }

    this.resend = new Resend(
      this.configService.getOrThrow<string>('RESEND_API_KEY'),
    );
    this.from = this.configService.getOrThrow<string>('EMAIL_FROM');
    this.frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
  }

  async sendVerificationEmail(input: {
    email: string;
    token: string;
  }): Promise<void> {
    const verificationUrl = `${this.frontendUrl}/verify-email?token=${encodeURIComponent(input.token)}`;

    const { error } = await this.getResend().emails.send({
      from: this.from,
      to: [TEST_RECIPIENT],
      subject: `[TEST → ${input.email}] Verify your email address`,
      html: `
        <p style="color:#6b7280;font-size:12px;">Original recipient: <strong>${input.email}</strong></p>
        <h2>Verify your email</h2>
        <p>Thanks for creating your HYBRA account.</p>
        <p>Please click the button below to verify your email address.</p>
        <p>
          <a
            href="${verificationUrl}"
            style="
              display:inline-block;
              padding:12px 20px;
              background:#111827;
              color:#ffffff;
              text-decoration:none;
              border-radius:6px;
            "
          >
            Verify Email
          </a>
        </p>
        <p>This link will expire soon.</p>
      `,
    });

    if (error) {
      throw new Error(`Failed to send verification email: ${error.message}`);
    }
  }

  async sendPasswordResetEmail(input: {
    email: string;
    token: string;
  }): Promise<void> {
    const resetPath = `/reset-password?token=${encodeURIComponent(input.token)}`;
    const frontendUrl = this.frontendUrl.replace(/\/+$/, '');
    const resetUrl = frontendUrl ? `${frontendUrl}${resetPath}` : resetPath;

    if (this.localOutboxPath) {
      await mkdir(dirname(this.localOutboxPath), { recursive: true });
      await appendFile(
        this.localOutboxPath,
        `${JSON.stringify({
          type: 'password-reset',
          email: input.email,
          token: input.token,
          resetUrl,
          createdAt: new Date().toISOString(),
        })}\n`,
        { mode: 0o600 },
      );
      return;
    }

    const { error } = await this.getResend().emails.send({
      from: this.from,
      to: [TEST_RECIPIENT],
      subject: `[TEST → ${input.email}] Reset your password`,
      html: `
        <p style="color:#6b7280;font-size:12px;">Original recipient: <strong>${input.email}</strong></p>
        <h2>Password reset</h2>
        <p>We received a request to reset your HYBRA password.</p>
        <p>Click the button below to choose a new password.</p>
        <p>
          <a
            href="${resetUrl}"
            style="
              display:inline-block;
              padding:12px 20px;
              background:#111827;
              color:#ffffff;
              text-decoration:none;
              border-radius:6px;
            "
          >
            Reset Password
          </a>
        </p>
        <p>This link will expire soon.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
      `,
    });

    if (error) {
      throw new Error(`Failed to send password reset email: ${error.message}`);
    }
  }

  async sendRegistrationOtp(email: string, otp: string): Promise<void> {
    if (this.localOutboxPath) {
      await mkdir(dirname(this.localOutboxPath), { recursive: true });
      await appendFile(
        this.localOutboxPath,
        `${JSON.stringify({ type: 'registration-otp', email, otp, createdAt: new Date().toISOString() })}\n`,
        { mode: 0o600 },
      );
      return;
    }

    const { error } = await this.getResend().emails.send({
      from: this.from,
      to: [TEST_RECIPIENT],
      subject: `[TEST → ${email}] Verify your email address`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <p style="color:#6b7280;font-size:12px;">Original recipient: <strong>${email}</strong></p>
        <h2>Verify your email</h2>
        <p>Use the following code to complete your registration:</p>
        <div style="
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 8px;
          padding: 16px;
          background: #f3f4f6;
          text-align: center;
          border-radius: 8px;
        ">
          ${otp}
        </div>
        <p>This code expires in 5 minutes.</p>
        <p>If you did not request this code, you can ignore this email.</p>
      </div>
    `,
    });

    if (error) {
      throw new Error(`Failed to send registration OTP: ${error.message}`);
    }
  }

  private getResend(): Resend {
    if (!this.resend) {
      throw new Error(
        'Email delivery is unavailable in local E2E outbox mode.',
      );
    }
    return this.resend;
  }
}
