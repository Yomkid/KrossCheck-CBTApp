// src/mail/mail.module.ts
import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';
import { MailService } from './mail.service';

@Module({
    imports: [
        ConfigModule.forRoot(),
        MailerModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (config: ConfigService) => ({
                transport: {
                    // Stream transport: builds MIME buffer, does NOT send over network
                    streamTransport: true,
                    buffer: true,
                    newline: 'windows',
                },
                defaults: {
                    from: config.get('SMTP_FROM') || `"KrossCheck" <${config.get('SMTP_USER')}>`,
                },
                template: {
                    dir: join(process.cwd(), 'templates'),
                    adapter: new HandlebarsAdapter({
                        gt: (a: any, b: any) => a > b,
                        eq: (a: any, b: any) => a === b,
                        lt: (a: any, b: any) => a < b,
                        and: (a: any, b: any) => a && b,
                        or: (a: any, b: any) => a || b,
                    }),
                    options: {
                        strict: true,
                    },
                },
            }),
            inject: [ConfigService],
        }),
    ],
    providers: [MailService],
    exports: [MailService],
})
export class MailModule {}