// src/auth/auth.controller.ts
import { Controller, Post, Body, Get, Query, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto';
import { Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) { }

  @Post('register')
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.auth.register(dto, req);
  }

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.auth.login(dto, req);
  }

  // src/auth/auth.controller.ts
  @Post('refresh')
  refreshToken(@Req() req: Request) {
    return this.auth.refreshToken(req);
  }

  @Get('verify-email')
  verifyEmail(@Query('token') token: string, @Req() req: Request) {
    return this.auth.verifyEmail(token, req);
  }

  @Post('resend-verification')
  resendVerification(@Body('email') email: string, @Req() req: Request) {
    return this.auth.resendVerificationEmail(email, req);
  }

  @Post('request-password-reset')
  requestReset(@Body('email') email: string, @Req() req: Request) {
    return this.auth.sendPasswordResetToken(email, req);
  }

  @Post('reset-password')
  resetPassword(@Body() body: { token: string; password: string }, @Req() req: Request) {
    return this.auth.resetPassword(body.token, body.password, req);
  }

  @Post('logout')
  logout(@Body('userId') userId: string, @Req() req: Request) {
    return this.auth.logout(userId, req);
  }
}
