import { SYSTEM_ADMIN_PERMISSION } from '../config/system-permissions.config';
// src/auth/auth.service.ts
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { RegisterDto, LoginDto } from './dto';
import * as bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service';
import { Request } from 'express';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mail: MailService,
    private auditLogsService: AuditLogsService,
  ) {}

  /** GOOGLE */

  /** GOOGLE OAUTH */

  /** GOOGLE OAUTH */
  
async validateOAuthUser(data: {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  emailVerified: boolean;
}) {
  if (data.emailVerified !== true) {
    throw new UnauthorizedException(
      'Google email address has not been verified.',
    );
  }

  const email = data.email.trim().toLowerCase();
  const googleId = data.googleId?.trim();

  if (!email || !googleId) {
    throw new BadRequestException(
      'Google account information is incomplete.',
    );
  }

  // 1. Check whether this Google account is already linked.
  const googleUser = await this.prisma.user.findUnique({
    where: { googleId },
  });

  if (googleUser) {
    if (googleUser.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is inactive. Please contact support.');
    }
    return googleUser;
  }
  // 2. Check whether an account with this email already exists.
  const existingUser = await this.prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    if (existingUser.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is inactive. Please contact support.');
    }

    if (existingUser.googleId && existingUser.googleId !== googleId) {
      throw new ConflictException(
        'This account is already linked to another Google account.',
      );
    }

    const wasUnverified = !existingUser.emailVerified;

    // Link Google to the existing account.
    const linkedUser = await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: existingUser.id },
        data: {
          googleId,
          emailVerified: true,
          avatar: existingUser.avatar ?? data.avatar,
          ...(wasUnverified ? { password: null } : {}),
        },
      });

      // Old verification links must no longer be usable.
      if (wasUnverified) {
        await tx.emailVerificationToken.deleteMany({
          where: { userId: existingUser.id },
        });
      }

      return updatedUser;
    });

    await this.auditLogsService.log({
      userId: linkedUser.id,
      action: 'GOOGLE_ACCOUNT_LINKED',
      entityType: 'User',
      entityId: linkedUser.id,
      entityName:
        `${linkedUser.firstName ?? ''} ${linkedUser.lastName ?? ''}`.trim(),
      metadata: {
        method: 'GOOGLE',
        emailVerified: true,
        previousEmailVerified: existingUser.emailVerified,
        passwordCredentialRemoved: wasUnverified,
      },
      notify: false,
      mail: false,
    });

    return linkedUser;
  }

  // 3. Create a completely new Google account.
  const referralCode = await this.generateUniqueReferralCode(
    data.firstName,
    data.lastName,
  );

  const user = await this.prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email,
        googleId,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        avatar: data.avatar,
        emailVerified: true,
        password: null,
        referralCode,
      },
    });

    await tx.wallet.create({
      data: {
        userId: newUser.id,
        balance: 0,
        currency: 'NGN',
        status: 'ACTIVE',
        maxBalance: 1000000,
        maxTransaction: 500000,
        dailyLimit: 200000,
      },
    });

    return newUser;
  });

  await this.auditLogsService.log({
    userId: user.id,
    action: 'REGISTER',
    entityType: 'User',
    entityId: user.id,
    entityName:
      `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
    metadata: {
      method: 'GOOGLE',
      emailVerified: true,
    },
    notify: false,
    mail: false,
  });

  return user;
}


  async loginWithOAuth(user: any, req: Request) {
    if (!user?.id || !user?.email) {
      throw new UnauthorizedException('Invalid Google authentication account.');
    }

    const currentUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, email: true, status: true },
    });

    if (!currentUser || currentUser.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is inactive. Please contact support.');
    }

    const token = this.signToken(currentUser.id, currentUser.email, {
      expiresIn: '7d',
      purpose: 'access',
    });

    await this.auditLogsService.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      metadata: {
        method: 'GOOGLE',
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return token;
  }

  /** REGISTER */
  async register(data: RegisterDto, req: Request) {
    // Normalize email
    const email = data.email.trim().toLowerCase();

    // Check if email already exists
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      // If account exists but is not verified, allow user to resend verification
      if (!existing.emailVerified) {
        throw new ConflictException({
          message:
            'An account with this email already exists but has not been verified.',
          code: 'EMAIL_EXISTS_UNVERIFIED',
          email,
        });
      }

      throw new ConflictException({
        message: 'An account with this email already exists.',
        code: 'EMAIL_ALREADY_TAKEN',
      });
    }

    // Hash password
    const hashed = await bcrypt.hash(data.password, 10);

    let referredById: string | undefined;

    // Validate referral code
    if (data.referralCode?.trim()) {
      const referrer = await this.prisma.user.findUnique({
        where: {
          referralCode: data.referralCode.trim().toUpperCase(),
        },
      });

      if (referrer) {
        referredById = referrer.id;
      }
    }

    // Referral expires after 12 months
    const referralExpiresAt = new Date();
    referralExpiresAt.setMonth(referralExpiresAt.getMonth() + 12);

    // Generate referral code safely
    const referralCode = await this.generateUniqueReferralCode(
      data.firstName,
      data.lastName,
    );

    // Create user + wallet atomically
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email,
          password: hashed,
          firstName: (data.firstName ?? '').trim(),
          lastName: (data.lastName ?? '').trim(),
          phone: data.phone ? data.phone.trim() : null,
          emailVerified: false,

          referralCode,

          referredById,
          referralExpiresAt: referredById ? referralExpiresAt : null,
        },
      });

      await tx.wallet.create({
        data: {
          userId: newUser.id,
          balance: 0,
          currency: 'NGN',
          status: 'ACTIVE',
          maxBalance: 300000,
          maxTransaction: 50000,
          dailyLimit: 50000,
        },
      });

      return newUser;
    });

    // Create verification token
    const token = this.signToken(user.id, user.email, {
      expiresIn: '24h',
      purpose: 'email_verification',
    });

    await this.prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    /*
     * Try sending email.
     *
     * IMPORTANT:
     * The user has already been created.
     * If SMTP fails, don't pretend registration failed completely.
     */
    let verificationEmailSent = false;

    try {
      await this.mail.sendEmailVerification(user.email, token, {
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
      });

      verificationEmailSent = true;
    } catch (error) {
      console.error('Failed to send verification email:', error);
    }

    // Log registration even though email delivery failed
    await this.auditLogsService.log({
      userId: user.id,
      action: 'REGISTER',
      entityType: 'User',
      entityId: user.id,
      entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      metadata: {
        method: 'EMAIL_PASSWORD',
        verificationEmailSent: false,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: false,
    });

    if (!verificationEmailSent) {
      return {
        message:
          'Registration successful, but we could not send the verification email. Please request a new verification email.',
        code: 'REGISTRATION_SUCCESS_EMAIL_FAILED',
        verificationEmailSent: false,
        user: this.getPublicUser(user),
      };
    }

    // Audit registration
    await this.auditLogsService.log({
      userId: user.id,
      action: 'REGISTER',
      entityType: 'User',
      entityId: user.id,
      entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      metadata: {
        method: 'EMAIL_PASSWORD',
        verificationEmailSent: true,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: false,
    });

    // Audit verification email
    await this.auditLogsService.log({
      userId: user.id,
      action: 'EMAIL_VERIFICATION_SENT',
      entityType: 'User',
      entityId: user.id,
      metadata: {
        destination: user.email,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return {
      message: 'Registration successful. Verification email sent.',
      code: 'REGISTRATION_SUCCESS',
      verificationEmailSent: true,
      user: this.getPublicUser(user),
    };
  }

  /** LOGIN */
  async login(data: LoginDto, req: Request) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: data.email },
      });
      if (!user) throw new UnauthorizedException('Invalid credentials');

      if (user.status !== 'ACTIVE') {
        throw new UnauthorizedException('This account is inactive. Please contact support.');
      }

      if (
        !user.password ||
        !(await bcrypt.compare(data.password, user.password))
      ) {
        throw new UnauthorizedException('Invalid credentials');
      }

      if (!user.emailVerified) {
        throw new UnauthorizedException(
          'Please check your email to verify your account before logging in.',
        );
      }

      const token = this.signToken(user.id, user.email, {
        expiresIn: '7d',
        purpose: 'access',
      });

      await this.auditLogsService.log({
        userId: user.id,
        action: 'LOGIN_SUCCESS',
        entityType: 'User',
        entityId: user.id,
        entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
        metadata: { method: 'EMAIL_PASSWORD' },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'] as string,
        notify: false,
        mail: false,
      });

      return {
        access_token: token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    } catch (err) {
      // log failure (do not reveal sensitive info)
      await this.auditLogsService.log({
        action: 'LOGIN_FAILED',
        entityType: 'User',
        metadata: { emailAttempted: data.email },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'] as string,
        notify: false,
        mail: false,
      });
      throw err;
    }
  }

  /** VERIFY EMAIL */
  async verifyEmail(token: string, req: Request) {
    if (!token) throw new UnauthorizedException('Token is required');

    let payload: any;
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { token },
    });
    if (!record)
      throw new UnauthorizedException('Token not found or already used');
    if (record.expiresAt < new Date()) {
      await this.prisma.emailVerificationToken.delete({ where: { token } });
      throw new UnauthorizedException('Token expired');
    }

    const user = await this.prisma.user.update({
      where: { id: payload.sub },
      data: { emailVerified: true },
    });

    await this.prisma.emailVerificationToken.delete({ where: { token } });

    await this.auditLogsService.log({
      userId: user.id,
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: user.id,
      entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: true,
    });

    return {
      message: 'Email verified successfully',
      user: { id: user.id, email: user.email },
    };
  }

  /** RESEND VERIFICATION */
  /** RESEND VERIFICATION */
  async resendVerificationEmail(email: string, req: Request) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new NotFoundException({
        message: 'No account was found with this email address.',
        code: 'USER_NOT_FOUND',
      });
    }

    if (user.emailVerified) {
      return {
        message: 'This email has already been verified.',
        code: 'EMAIL_ALREADY_VERIFIED',
      };
    }

    const token = this.signToken(user.id, user.email, {
      expiresIn: '24h',
      purpose: 'email_verification',
    });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const existingToken = await this.prisma.emailVerificationToken.findFirst({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (existingToken) {
      await this.prisma.emailVerificationToken.update({
        where: {
          id: existingToken.id,
        },
        data: {
          token,
          expiresAt,
        },
      });
    } else {
      await this.prisma.emailVerificationToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt,
        },
      });
    }

    try {
      await this.mail.sendEmailVerification(user.email, token, {
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
      });
    } catch (error) {
      console.error(
        `Failed to resend verification email to ${user.email}`,
        error,
      );

      throw new ServiceUnavailableException({
        message:
          'We could not send the verification email right now. Please try again shortly.',
        code: 'EMAIL_SERVICE_UNAVAILABLE',
      });
    }

    await this.auditLogsService.log({
      userId: user.id,
      action: 'RESEND_VERIFICATION_EMAIL',
      entityType: 'User',
      entityId: user.id,
      metadata: {
        destination: user.email,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return {
      message: 'Verification email sent successfully.',
      code: 'VERIFICATION_EMAIL_SENT',
    };
  }

  /** SEND PASSWORD RESET TOKEN (generic response to avoid enumeration) */
  async sendPasswordResetToken(email: string, req: Request) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = this.signToken(user.id, user.email, {
        expiresIn: '30m',
        purpose: 'password_reset',
      });
      await this.mail.sendPasswordReset(user.email, token, {
        name: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      });

      await this.auditLogsService.log({
        userId: user.id,
        action: 'PASSWORD_RESET_REQUEST',
        entityType: 'User',
        entityId: user.id,
        metadata: { destination: email },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'] as string,
        notify: false,
        mail: false,
      });
    } else {
      // Log an attempted reset (no userId) — still do not reveal existence externally
      await this.auditLogsService.log({
        action: 'PASSWORD_RESET_REQUEST',
        entityType: 'User',
        metadata: { destinationAttempt: email },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'] as string,
        notify: false,
        mail: false,
      });
    }

    return {
      message:
        'If an account with that email exists, a reset link has been sent.',
    };
  }

  /** RESET PASSWORD */
  async resetPassword(token: string, newPassword: string, req: Request) {
    if (!token) throw new BadRequestException('Token is required');
    let payload: any;
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (payload.purpose !== 'password_reset')
      throw new UnauthorizedException('Invalid token purpose');

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw new NotFoundException('User not found');

    const hashed = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashed },
    });

    await this.auditLogsService.log({
      userId: user.id,
      action: 'PASSWORD_RESET_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: true,
    });

    return { message: 'Password reset successful' };
  }

  /** LOGOUT */
  async logout(userId: string, req: Request) {
    await this.auditLogsService.log({
      userId,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: userId,
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return { message: 'Logged out successfully.' };
  }

  // src/auth/auth.service.ts
  async refreshToken(req: Request) {
    // Get the refresh token from cookies
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found');
    }

    // Verify refresh token and get user
    const payload = this.jwt.verify(refreshToken, {
      secret: process.env.JWT_REFRESH_SECRET,
    });

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Generate new access token
    const accessToken = this.jwt.sign(
      { sub: user.id, email: user.email },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: '15m', // Short-lived access token
      },
    );

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
        // include other user fields you need
      },
    };
  }

  // Add this new method
  async sendUserInvitation(
    userId: string,
    email: string,
    userData: { firstName: string; lastName: string },
    orgId: string,
    req?: any,
  ) {
    const inviteToken = this.signToken(userId, email, {
      expiresIn: '7d',
      purpose: 'set_password',
    });

    await this.mail.sendInvite(email, inviteToken, {
      firstName: userData.firstName,
      lastName: userData.lastName,
    });

    await this.auditLogsService.log({
      userId,
      orgId,
      action: 'INVITATION_SENT',
      entityType: 'User',
      entityId: userId,
      metadata: { destination: email },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return { message: 'Invitation sent successfully' };
  }

  // Add method to accept invitation (set password)
  async acceptInvitation(token: string, newPassword: string, req: Request) {
    if (!token) throw new BadRequestException('Token is required');

    let payload: any;
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired invitation token');
    }

    if (payload.purpose !== 'set_password') {
      throw new UnauthorizedException('Invalid token purpose');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) throw new NotFoundException('User not found');

    // Check if user already has a password set
    if (user.password) {
      throw new BadRequestException('User already has a password set');
    }

    // Set the password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        emailVerified: true, // Auto-verify when setting password
      },
    });

    await this.auditLogsService.log({
      userId: user.id,
      action: 'INVITATION_ACCEPTED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: false,
    });

    // Generate access token for immediate login
    const accessToken = this.signToken(user.id, user.email, {
      expiresIn: '7d',
      purpose: 'access',
    });

    return {
      message: 'Password set successfully',
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  /** helper to sign tokens */
  private signToken(
    userId: string,
    email: string,
    opts?: { expiresIn?: string; purpose?: string },
  ): string {
    const payload: any = { sub: userId, email };
    if (opts?.purpose) payload.purpose = opts.purpose;
    const signOptions = opts?.expiresIn
      ? { expiresIn: opts.expiresIn }
      : undefined;
    return this.jwt.sign(payload, signOptions);
  }

  // --------------------------------------------------
  // Replace existing switchActiveOrganization with this
  // --------------------------------------------------
  async switchActiveOrganization(userId: string, orgId: string, req?: any) {
    if (!orgId) {
      throw new BadRequestException('Organization ID is required');
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
      include: {
        org: true,
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (
      !membership ||
      membership.status !== 'ACTIVE' ||
      !membership.org ||
      !membership.role ||
      membership.role.orgId !== membership.orgId
    ) {
      throw new ForbiddenException(
        'You are not authorised to access this organisation',
      );
    }

    if (membership.org.isSystem) {
      const isSystemAdmin = membership.role.rolePermissions.some(
        (rp) =>
          rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
          rp.permission.orgId === null,
      );

      if (!isSystemAdmin) {
        throw new ForbiddenException(
          'System Platform access is restricted to authorised system administrators',
        );
      }
    }

    // Organisation selection belongs to this session, not the user's
    // persistent default membership.
    const accessToken = this.jwt.sign(
      {
        sub: userId,
        email: req?.user?.email ?? undefined,
        activeOrgId: orgId,
      },
      { expiresIn: '7d' },
    );

    await this.auditLogsService.log({
      orgId,
      userId,
      action: 'ORG_SWITCHED',
      entityType: 'Membership',
      entityId: membership.id,
      entityName: membership.org.name,
      metadata: { role: membership.role.name },
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: false,
      mail: false,
    });

    const memberships = await this.prisma.membership.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        org: true,
        role: true,
      },
      orderBy: { isDefault: 'desc' },
    });

    const validMemberships = memberships.filter(
      (m) => m.role?.orgId === m.orgId,
    );

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    return {
      access_token: accessToken,
      message: `Switched to organization ${membership.org.name}`,
      user,
      org: {
        id: membership.org.id,
        name: membership.org.name,
        slug: membership.org.slug,
        isSystem: membership.org.isSystem,
      },
      role: {
        id: membership.role.id,
        name: membership.role.name,
      },
      memberships: validMemberships.map((m) => ({
        membershipId: m.id,
        org: {
          id: m.org.id,
          name: m.org.name,
          slug: m.org.slug,
          logo: m.org.logo,
          description: m.org.description,
          status: m.org.status,
          isSystem: m.org.isSystem,
        },
        role: m.role
          ? { id: m.role.id, name: m.role.name }
          : null,
        isDefault: !!m.isDefault,
        status: m.status,
      })),
    };
  }

  // src/auth/auth.service.ts
  async getProfile(userId: string, requestedOrgId?: string) {
    // 1️⃣ Fetch the user with memberships and roles
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          orderBy: { isDefault: 'desc' }, // ← default membership first
          include: {
            org: true,
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    if (!user) return null;
    // Backfill referralCode for accounts created before the referral system existed.
    // New signups already get one from register(), so this only ever fires once per old account.
    let referralCode = user.referralCode;
    if (!referralCode) {
      referralCode = await this.generateUniqueReferralCode(
        user.firstName,
        user.lastName,
      );
      await this.prisma.user.update({
        where: { id: user.id },
        data: { referralCode },
      });
    }

    // Only active memberships with roles belonging to their organisation are valid.
    const activeMemberships = user.memberships.filter(
      (m) => m.status === 'ACTIVE' && m.role?.orgId === m.orgId,
    );

    const activeMembership = requestedOrgId
      ? activeMemberships.find((m) => m.orgId === requestedOrgId) ?? null
      : activeMemberships.find((m) => m.isDefault) ??
        activeMemberships[0] ??
        null;

    if (requestedOrgId && !activeMembership) {
      throw new ForbiddenException(
        'You do not have an active membership in the selected organisation',
      );
    }

    // 2️⃣ Helper types
    type SectorSummary = {
      id: string;
      name: string;
      orgId: string | null;
      type: string;
    };
    type SubscriptionSummary = {
      id: string;
      status: string;
      planName: string;
      amount: number;
      startDate: Date;
      endDate: Date;
    };
    type PermissionSummary = { id: string; name: string; orgId: string | null };

    // 3️⃣ Accessible sectors
    let accessibleSectors: SectorSummary[] = [];
    const systemSectors = await this.prisma.sector.findMany({
      where: { orgId: null, isActive: true },
      select: { id: true, name: true, orgId: true, type: true },
    });
    accessibleSectors.push(...systemSectors);

    if (activeMembership) {
      const orgSectors = await this.prisma.sector.findMany({
        where: { orgId: activeMembership.orgId, isActive: true },
        select: { id: true, name: true, orgId: true, type: true },
      });
      accessibleSectors.push(...orgSectors);
    }

    // 4️⃣ Subscriptions (user + org)
    const userSubscriptions = await this.prisma.subscription.findMany({
      where: { userId },
      include: { plan: true, invoices: true },
    });
    const orgSubscriptions = activeMembership
      ? await this.prisma.subscription.findMany({
          where: { orgId: activeMembership.orgId },
          include: { plan: true, invoices: true },
        })
      : [];

    const subscriptions: SubscriptionSummary[] = [
      ...userSubscriptions.map((sub) => ({
        id: sub.id,
        status: sub.status,
        planName: sub.plan.name,
        amount: Number(sub.invoices?.[0]?.amount ?? 0),
        startDate: sub.startDate,
        endDate: sub.endDate,
      })),
      ...orgSubscriptions.map((sub) => ({
        id: sub.id,
        status: sub.status,
        planName: sub.plan.name,
        amount: Number(sub.invoices?.[0]?.amount ?? 0),
        startDate: sub.startDate,
        endDate: sub.endDate,
      })),
    ];

    const currentPlan =
      subscriptions
        .filter((s) => s.status === 'ACTIVE')
        .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0] ?? null;

    // 5️⃣ Role-aware metrics
    let metrics = {};

    const isSystemAdmin =
      activeMembership?.org?.isSystem === true &&
      activeMembership.role.rolePermissions.some(
        (rp) =>
          rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
          rp.permission.orgId === null,
      );

    const isOrgAdmin =
      !!activeMembership &&
      !activeMembership.org?.isSystem &&
      ['ADMIN', 'OWNER'].includes(activeMembership.role.name.toUpperCase());

    const adminOrgIds = isOrgAdmin ? [activeMembership.orgId] : [];

    if (isSystemAdmin) {
      // Global system metrics
      metrics = {
        totalUsers: await this.prisma.user.count(),
        totalOrgs: await this.prisma.organization.count(),
        totalExams: await this.prisma.exam.count(),
        totalSubscriptions: await this.prisma.subscription.count(),
      };
    } else if (isOrgAdmin) {
      // Org-level metrics
      metrics = {
        totalUsers: await this.prisma.membership.count({
          where: { orgId: { in: adminOrgIds } },
        }),
        totalExams: await this.prisma.exam.count({
          where: { orgId: { in: adminOrgIds } },
        }),
        totalSubscriptions: await this.prisma.subscription.count({
          where: { orgId: { in: adminOrgIds } },
        }),
      };
    } else {
      // Individual user metrics
      metrics = {
        totalExams: await this.prisma.examResult.count({
          where: { attempt: { userId } },
        }),
        passedExams: await this.prisma.examResult.count({
          where: { attempt: { userId }, passed: true },
        }),
      };
    }

    // 6️⃣ Permissions
    const permissionMap = new Map<string, PermissionSummary>();

    if (activeMembership) {
      for (const rp of activeMembership.role.rolePermissions) {
        const permission = rp.permission;

        if (
          permission.orgId !== null &&
          permission.orgId !== activeMembership.orgId
        ) {
          continue;
        }

        const key = `${permission.orgId ?? 'global'}:${permission.id}`;
        permissionMap.set(key, {
          id: permission.id,
          name: permission.name,
          orgId: permission.orgId,
        });
      }
    }

    const permissions = [...permissionMap.values()];

    // 7️⃣ Wallet
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    // 8️⃣ Determine active organization
    let activeOrg: {
      id: string;
      name: string;
      slug: string;
      isSystem: boolean;
    } | null = null;

    if (activeMembership) {
      activeOrg = {
        id: activeMembership.org.id,
        name: activeMembership.org.name,
        slug: activeMembership.org.slug,
        isSystem: activeMembership.org.isSystem,
      };
    }

    // 7️⃣ Response
    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
        emailVerified: user.emailVerified,
        phone: user.phone,
        avatar: user.avatar,
        status: user.status,
        referralCode: user.referralCode,
      },
      org: activeOrg, // ✅ ADD THIS
      role: !!activeMembership,
      memberships: activeMemberships.map((m) => ({
        org: {
          id: m.org.id,
          name: m.org.name,
          slug: m.org.slug,
          isSystem: m.org.isSystem,
        },
        role: {
          id: m.role.id,
          name: m.role.name,
          isSystem: m.role.isSystem,
        },
        status: m.status,
        isDefault: m.isDefault,
      })),
      sectors: accessibleSectors,
      subscriptions,
      currentPlan,
      metrics,
      permissions,
      wallet,
    };
  }

  // Add this method to AuthService
  async updateProfile(userId: string, data: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone || undefined,
        timezone: data.timezone,
        locale: data.locale,
      },
    });

    const { password, ...result } = user;
    return {
      user: result,
      message: 'Profile updated successfully',
    };
  }

  private async generateUniqueReferralCode(
    firstName?: string | null,
    lastName?: string | null,
  ): Promise<string> {
    const rawBase = firstName || lastName || 'USER';

    const base =
      rawBase
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 5) || 'USER';

    for (let attempt = 0; attempt < 10; attempt++) {
      const suffix = Math.floor(100000 + Math.random() * 900000);

      const referralCode = `${base}${suffix}`;

      const existing = await this.prisma.user.findUnique({
        where: { referralCode },
        select: { id: true },
      });

      if (!existing) {
        return referralCode;
      }
    }

    // Extremely unlikely fallback
    return `USER${Date.now().toString().slice(-10)}`;
  }

  private getPublicUser(user: any) {
    const { password, ...publicUser } = user;
    return publicUser;
  }
}
