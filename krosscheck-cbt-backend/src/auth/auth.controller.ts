// src/auth/auth.controller.ts
import { Controller, Post, Body, Get, Query, Req, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto';
import { Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UseGuards, Patch, Param } from '@nestjs/common/decorators';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) { }

// GOOGLE AUTH


  // GOOGLE AUTH

  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {
    // Passport handles the redirect to Google.
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthCallback(
    @Req() req: Request,
    @Res() res: Response,
  ) {
    try {
      const token = await this.auth.loginWithOAuth(
        req.user,
        req,
      );

      return res.redirect(
        `${process.env.FRONTEND_URL}/callback?token=${encodeURIComponent(token)}`,
      );
    } catch (error) {
      console.error('Google OAuth callback failed:', error);

      return res.redirect(
        `${process.env.FRONTEND_URL}/login?error=oauth_failed`,
      );
    }
  }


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

  // @UseGuards(JwtAuthGuard)
  // @Patch('switch-org')
  // async switchOrg(@Req() req: any, @Body('orgId') orgId: string) {
  //   return this.auth.switchActiveOrganization(req.user.id, orgId, req);
  // }

  @UseGuards(JwtAuthGuard)
  @Post('switch-org/:orgId')
  async switchOrganization(@Req() req: any, @Param('orgId') orgId: string) {
    return this.auth.switchActiveOrganization(req.user.id, orgId, req);
  }



  // src/auth/auth.controller.ts
  @Get("me")
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req) {
    return this.auth.getProfile(req.user.id)  // ✅ req.user.id comes from JWT
  }


  @UseGuards(JwtAuthGuard)
  @Post('invitations/send/:userId')
  async sendInvitation(
    @Param('userId') userId: string,
    @Body('email') email: string,
    @Body('firstName') firstName: string,
    @Body('lastName') lastName: string,
    @Body('orgId') orgId: string,
    @Req() req: any,
  ) {
    return this.auth.sendUserInvitation(
      userId,
      email,
      { firstName, lastName },
      orgId,
      req
    );
  }

  @Post('invitations/accept')
  async acceptInvitation(
    @Body('token') token: string,
    @Body('password') password: string,
    @Req() req: any,
  ) {
    return this.auth.acceptInvitation(token, password, req);
  }


  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(req.user.id, dto);
  }
}
