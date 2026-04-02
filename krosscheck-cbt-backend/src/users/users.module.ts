// src/users/users.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { MailModule } from '../mail/mail.module'; // Import MailModule
import { AuthModule } from '../auth/auth.module'; // Import AuthModule

@Module({
  imports: [MailModule, forwardRef(() => AuthModule)],
  controllers: [UsersController],
  providers: [UsersService], // Remove MailService from providers
  exports: [UsersService],
})
export class UsersModule { }