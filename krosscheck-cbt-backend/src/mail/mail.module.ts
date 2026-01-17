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
                    host: config.get('SMTP_HOST'),
                    port: config.get<number>('SMTP_PORT'),
                    secure: false,
                    auth: {
                        user: config.get('SMTP_USER'),
                        pass: config.get('SMTP_PASS'),
                    },
                },
                defaults: {
                    from: `"KrossCheck" <${config.get('SMTP_USER')}>`,
                },
                template: {
                    dir: join(process.cwd(), 'templates'),
                    adapter: new HandlebarsAdapter({
                        // ✅ Register Handlebars helpers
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
export class MailModule { }

// src/mail/mail.module.ts

// import { Module } from '@nestjs/common';
// import { MailerModule } from '@nestjs-modules/mailer';
// import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
// import { ConfigModule, ConfigService } from '@nestjs/config';
// import { MailService } from './mail.service';
// import { join } from 'path';

// @Module({
//   imports: [
//     MailerModule.forRootAsync({
//       imports: [ConfigModule],
//       inject: [ConfigService],
//       useFactory: async (config: ConfigService) => ({
//         transport: {
//           host: config.get('MAIL_HOST'),
//           port: config.get('MAIL_PORT'),
//           secure: false,
//           auth: {
//             user: config.get('MAIL_USER'),
//             pass: config.get('MAIL_PASSWORD'),
//           },
//         },
//         defaults: {
//           from: `"${config.get('MAIL_FROM_NAME')}" <${config.get('MAIL_FROM_ADDRESS')}>`,
//         },
//         template: {
//           dir: join(process.cwd(), 'templates'),
//           adapter: new HandlebarsAdapter({
//             // ✅ Register Handlebars helpers
//             gt: (a: any, b: any) => a > b,
//             eq: (a: any, b: any) => a === b,
//             lt: (a: any, b: any) => a < b,
//             and: (a: any, b: any) => a && b,
//             or: (a: any, b: any) => a || b,
//           }),
//           options: {
//             strict: true,
//           },
//         },
//       }),
//     }),
//   ],
//   providers: [MailService],
//   exports: [MailService],
// })
// export class MailModule {}