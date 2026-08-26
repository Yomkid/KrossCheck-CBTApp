// src/auth/auth.service.ts
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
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
  ) { }

  /** REGISTER */
  async register(data: RegisterDto, req: Request) {
    // 1️⃣ Check if email already exists
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) throw new UnauthorizedException('Email already taken');

    // 2️⃣ Hash password
    const hashed = await bcrypt.hash(data.password, 10);

    let referredById: string | undefined;

    if (data.referralCode) {
      const referrer = await this.prisma.user.findUnique({
        where: { referralCode: data.referralCode },
      });
      if (referrer) referredById = referrer.id;
    }

    const twelveMonthsFromNow = new Date();
    twelveMonthsFromNow.setMonth(twelveMonthsFromNow.getMonth() + 12);

    // 3️⃣ Create user + wallet atomically (safer)
    const user = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: data.email,
          password: hashed,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || null,
          emailVerified: false,
          referredById,
          referralExpiresAt: referredById ? twelveMonthsFromNow : null,
          referralCode: this.generateReferralCode(data.firstName, data.lastName),
        },
      });

      // 4️⃣ Create wallet immediately after user creation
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

    // 5️⃣ Create verification token (JWT)
    const token = this.signToken(user.id, user.email, {
      expiresIn: '24h',
      purpose: 'email_verification',
    });

    await this.prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      },
    });

    // 6️⃣ Send verification email
    await this.mail.sendEmailVerification(user.email, token, {
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
    });

    // 7️⃣ Audit: register
    await this.auditLogsService.log({
      userId: user.id,
      action: 'REGISTER',
      entityType: 'User',
      entityId: user.id,
      entityName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      metadata: { method: 'EMAIL_PASSWORD' },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: true,
      mail: false,
    });

    // 8️⃣ Audit: verification sent
    await this.auditLogsService.log({
      userId: user.id,
      action: 'EMAIL_VERIFICATION_SENT',
      entityType: 'User',
      entityId: user.id,
      metadata: { destination: user.email },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    // 9️⃣ Return user (without password)
    const { password, ...publicUser } = user as any;

    return {
      message: 'Registration successful. Verification email sent.',
      user: publicUser,
    };
  }


  /** LOGIN */
  async login(data: LoginDto, req: Request) {
    try {
      const user = await this.prisma.user.findUnique({ where: { email: data.email } });
      if (!user) throw new UnauthorizedException('Invalid credentials');

      const match = await bcrypt.compare(data.password, user.password);
      if (!match) throw new UnauthorizedException('Invalid credentials');

      if (!user.emailVerified) {
        throw new UnauthorizedException('Please check your email to verify your account before logging in.');
      }

      const token = this.signToken(user.id, user.email, { expiresIn: '7d', purpose: 'access' });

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

      return { access_token: token, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName } };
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

    const record = await this.prisma.emailVerificationToken.findUnique({ where: { token } });
    if (!record) throw new UnauthorizedException('Token not found or already used');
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

    return { message: 'Email verified successfully', user: { id: user.id, email: user.email } };
  }

  /** RESEND VERIFICATION */
  async resendVerificationEmail(email: string, req: Request) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('User not found');
    if (user.emailVerified) return { message: 'Email already verified' };

    const token = this.signToken(user.id, user.email, { expiresIn: '24h', purpose: 'email_verification' });

    const existing = await this.prisma.emailVerificationToken.findFirst({ where: { userId: user.id } });
    if (existing) {
      await this.prisma.emailVerificationToken.update({ where: { id: existing.id }, data: { token, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24) } });
    } else {
      await this.prisma.emailVerificationToken.create({ data: { userId: user.id, token, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24) } });
    }

    await this.mail.sendEmailVerification(user.email, token, { firstName: user.firstName ?? '', lastName: user.lastName ?? '' });

    await this.auditLogsService.log({
      userId: user.id,
      action: 'RESEND_VERIFICATION_EMAIL',
      entityType: 'User',
      entityId: user.id,
      metadata: { destination: email },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'] as string,
      notify: false,
      mail: false,
    });

    return { message: 'Verification email resent' };
  }

  /** SEND PASSWORD RESET TOKEN (generic response to avoid enumeration) */
  async sendPasswordResetToken(email: string, req: Request) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = this.signToken(user.id, user.email, { expiresIn: '30m', purpose: 'password_reset' });
      await this.mail.sendPasswordReset(user.email, token, { name: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() });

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

    return { message: 'If an account with that email exists, a reset link has been sent.' };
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

    if (payload.purpose !== 'password_reset') throw new UnauthorizedException('Invalid token purpose');

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new NotFoundException('User not found');

    const hashed = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({ where: { id: user.id }, data: { password: hashed } });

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
      }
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
  async sendUserInvitation(userId: string, email: string, userData: { firstName: string; lastName: string }, orgId: string, req?: any) {
    const inviteToken = this.signToken(userId, email, {
      expiresIn: '7d',
      purpose: 'set_password'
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
      where: { id: payload.sub }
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
      purpose: 'access'
    });

    return {
      message: 'Password set successfully',
      access_token: accessToken,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName }
    };
  }


  /** helper to sign tokens */
  private signToken(userId: string, email: string, opts?: { expiresIn?: string; purpose?: string }): string {
    const payload: any = { sub: userId, email };
    if (opts?.purpose) payload.purpose = opts.purpose;
    const signOptions = opts?.expiresIn ? { expiresIn: opts.expiresIn } : undefined;
    return this.jwt.sign(payload, signOptions);
  }



  // --------------------------------------------------
  // Replace existing switchActiveOrganization with this
  // --------------------------------------------------
  async switchActiveOrganization(userId: string, orgId: string, req?: any) {
    if (!orgId) throw new BadRequestException('Organization ID is required');

    // Verify membership (and include org + role)
    const membership = await this.prisma.membership.findUnique({
      where: { userId_orgId: { userId, orgId } },
      include: { org: true, role: true },
    });

    if (!membership || membership.status !== 'ACTIVE') {
      throw new ForbiddenException('You are not an active member of this organization');
    }

    // Atomic update: clear previous defaults, set this membership as default
    await this.prisma.$transaction([
      this.prisma.membership.updateMany({
        where: { userId },
        data: { isDefault: false },
      }),
      this.prisma.membership.update({
        where: { id: membership.id },
        data: { isDefault: true },
      }),
    ]);

    // (Re)build JWT payload with activeOrg and role info
    const payload: any = { sub: userId, email: req?.user?.email ?? undefined };
    payload.activeOrgId = orgId;
    payload.roleId = membership.role?.id;
    payload.roleName = membership.role?.name;

    // Sign token (keep same expiry as login)
    const accessToken = this.jwt.sign(payload, { expiresIn: '7d' });

    // Audit log
    await this.auditLogsService.log({
      orgId,
      userId,
      action: 'ORG_SWITCHED',
      entityType: 'Membership',
      entityId: membership.id,
      entityName: `${membership.org?.name}`,
      metadata: { role: membership.role?.name ?? null },
      ipAddress: req?.ip ?? undefined,
      userAgent: req?.headers?.['user-agent'] ?? undefined,
      notify: false,
      mail: false,
    });

    // Re-fetch memberships so we can return the fresh list (including isDefault flags)
    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      include: { org: true, role: true },
      orderBy: { isDefault: 'desc' }, // default first if useful
    });

    // Also return minimal user object - helpful for frontend to update user state if needed
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });

    return {
      access_token: accessToken,
      message: `Switched to organization ${membership.org?.name}`,
      user,
      org: { id: membership.org.id, name: membership.org.name, slug: membership.org.slug, isSystem: membership.org.isSystem },
      role: membership.role ? { id: membership.role.id, name: membership.role.name } : null,
      memberships: memberships.map(m => ({
        membershipId: m.id,
        org: {
          id: m.org.id,
          name: m.org.name,
          slug: m.org.slug,
          logo: m.org.logo,
          description: m.org.description,
          status: m.org.status,
        },
        role: m.role ? { id: m.role.id, name: m.role.name } : null,
        isDefault: !!m.isDefault,
        status: m.status,
      })),
    };
  }


  // src/auth/auth.service.ts
  async getProfile(userId: string) {
    // 1️⃣ Fetch the user with memberships and roles
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          orderBy: { isDefault: 'desc' }, // ← default membership first
          include: {
            org: true,
            role: { include: { rolePermissions: { include: { permission: true } } } },
          },
        },
      },
    });

    if (!user) return null;

    // 2️⃣ Helper types
    type SectorSummary = { id: string; name: string; orgId: string | null; type: string };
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

    if (user.memberships.length > 0) {
      const orgIds = user.memberships.map(m => m.orgId);
      const orgSectors = await this.prisma.sector.findMany({
        where: { orgId: { in: orgIds }, isActive: true },
        select: { id: true, name: true, orgId: true, type: true },
      });
      accessibleSectors.push(...orgSectors);
    }

    // 4️⃣ Subscriptions (user + org)
    const userSubscriptions = await this.prisma.subscription.findMany({
      where: { userId },
      include: { plan: true, invoices: true },
    });
    const orgIds = user.memberships.map(m => m.orgId);
    const orgSubscriptions = await this.prisma.subscription.findMany({
      where: { orgId: { in: orgIds } },
      include: { plan: true, invoices: true },
    });

    const subscriptions: SubscriptionSummary[] = [
      ...userSubscriptions.map(sub => ({
        id: sub.id,
        status: sub.status,
        planName: sub.plan.name,
        amount: Number(sub.invoices?.[0]?.amount ?? 0),
        startDate: sub.startDate,
        endDate: sub.endDate,
      })),
      ...orgSubscriptions.map(sub => ({
        id: sub.id,
        status: sub.status,
        planName: sub.plan.name,
        amount: Number(sub.invoices?.[0]?.amount ?? 0),
        startDate: sub.startDate,
        endDate: sub.endDate,
      })),
    ];

    const currentPlan = subscriptions
      .filter(s => s.status === "ACTIVE")
      .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())[0] ?? null;

    // 5️⃣ Role-aware metrics
    let metrics = {};

    const isSystemAdmin = user.memberships.some(m => m.org?.isSystem && m.role.isSystem);
    const isOrgAdmin = user.memberships.some(
      m => !m.org?.isSystem && m.role.name.toUpperCase() === "ADMIN"
    );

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
      const adminOrgIds = user.memberships
        .filter(m => m.role.name.toUpperCase() === "ADMIN")
        .map(m => m.orgId);

      metrics = {
        totalUsers: await this.prisma.membership.count({ where: { orgId: { in: adminOrgIds } } }),
        totalExams: await this.prisma.exam.count({ where: { orgId: { in: adminOrgIds } } }),
        totalSubscriptions: await this.prisma.subscription.count({ where: { orgId: { in: adminOrgIds } } }),
      };
    } else {
      // Individual user metrics
      metrics = {
        totalExams: await this.prisma.examResult.count({ where: { attempt: { userId } } }),
        passedExams: await this.prisma.examResult.count({ where: { attempt: { userId }, passed: true } }),
      };
    }

    // 6️⃣ Permissions
    const permissions: PermissionSummary[] = [];
    const systemPermissions = await this.prisma.permission.findMany({
      where: { orgId: null },
      select: { id: true, name: true, orgId: true },
    });
    permissions.push(...systemPermissions);

    for (const m of user.memberships) {
      const rolePerms = m.role.rolePermissions.map(rp => ({
        id: rp.permission.id,
        name: rp.permission.name,
        orgId: rp.permission.orgId,
      }));
      permissions.push(...rolePerms);
    }

    // 7️⃣ Wallet
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    })


    // 8️⃣ Determine active organization
    let activeOrg: {
      id: string;
      name: string;
      slug: string;
      isSystem: boolean;
    } | null = null;

    if (user.memberships.length > 0) {
      const defaultMembership = user.memberships.find(m => m.isDefault)
        ?? user.memberships[0]
        ?? null;

      // ✅ No `const` — assigns to the outer `activeOrg`
      activeOrg = defaultMembership ? {
        id: defaultMembership.org.id,
        name: defaultMembership.org.name,
        slug: defaultMembership.org.slug,
        isSystem: defaultMembership.org.isSystem,
      } : null;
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
      },
      org: activeOrg, // ✅ ADD THIS
      role: user.memberships.length > 0,
      memberships: user.memberships.map(m => ({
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
      message: 'Profile updated successfully'
    };
  }


  private generateReferralCode(firstName?: string, lastName?: string): string {
    const base = (firstName || lastName || 'USER').toUpperCase().slice(0, 5);
    const suffix = Math.floor(1000 + Math.random() * 9000);
    return `${base}${suffix}`;
  }
}
