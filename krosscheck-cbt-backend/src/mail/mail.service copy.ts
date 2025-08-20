// src/mail/mail.service.ts
import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
    constructor(private mailer: MailerService) { }

    async sendEmailVerification(to: string, token: string, userData: { firstName: string; lastName?: string }) {
        const verifyUrl = `http://localhost:3000/auth/verify-email?token=${token}`;
        await this.mailer.sendMail({
            to,
            subject: 'Verify Your Email',
            template: 'verify',
            context: { verifyUrl, ...userData },
        });

    }

    async sendPasswordReset(
        to: string,
        token: string,
        userData: { firstName: string; lastName?: string }
    ) {
        const resetUrl = `http://localhost:3000/auth/reset-password?token=${token}`;
        await this.mailer.sendMail({
            to,
            subject: 'Reset Your Password',
            template: 'reset-password',
            context: { resetUrl, ...userData },
        });
    }

}