// src/mail/mail.service.ts
import { Injectable, Logger} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  constructor(
    private mailer: MailerService,
    private config: ConfigService,
  ) {}

  async sendEmailVerification(to: string, token: string, userData: { firstName: string; lastName?: string }) {
    const verifyUrl = `${this.config.get('FRONTEND_URL') || 'http://localhost:3000'}/auth/verify-email?token=${token}`;
    await this.mailer.sendMail({
      to,
      subject: 'Verify Your Email',
      template: 'verify',
      context: { verifyUrl, ...userData },
    });
  }

  async sendPasswordReset(to: string, token: string, opts: { name?: string } = {}) {
    const resetUrl = `${this.config.get('FRONTEND_URL') || 'http://localhost:3000'}/auth/reset-password?token=${token}`;
    // try to use reset-password template if available
    try {
      await this.mailer.sendMail({
        to,
        subject: 'Reset your password',
        template: 'reset-password',
        context: { resetUrl, name: opts.name ?? '' },
      });
    } catch {
      // fallback to plain html
      await this.mailer.sendMail({
        to,
        subject: 'Reset your password',
        html: `<p>Hello ${opts.name ?? ''},</p>
               <p>Click to reset your password: <a href="${resetUrl}">Reset password</a></p>`,
      });
    }
  }

  async sendGenericEmail(to: string, payload: { subject: string; body: string }) {
    await this.mailer.sendMail({
      to,
      subject: payload.subject,
      html: payload.body,
    });
  }

  async sendOrgInvite(to: string, token: string, context: { orgName: string; inviterName?: string; roleName?: string }) {
    const acceptUrl = `${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/invitations/accept?token=${token}`;
    try {
      await this.mailer.sendMail({
        to,
        subject: `Invitation to join ${context.orgName}`,
        template: 'org-invite', // optional - if you have handlebars template
        context: { acceptUrl, ...context },
      });
    } catch (err) {
      this.logger.warn('sendOrgInvite failed (mail send), falling back to log', err?.message ?? err);
      // not throwing — invitation still created in DB even if mail fails
    }
  }
}
