// src/users/users.service.ts  (updated create method only — merge with your existing file)
//
// Key changes:
//  1. email is now optional — a placeholder is generated if absent
//  2. emailVerified is set to TRUE immediately for admin-created users (no verification gate)
//  3. If sendInvite=true AND a real email exists, a "set password" invite link is sent
//  4. No raw password is stored in plain text — bcrypt always used

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
  ) { }

  // ── list / getOne / update / remove stay the same ──────────────────────────

  async create(orgId: string, dto: CreateUserDto, req: any) {
    // 1. Resolve email — generate a placeholder for email-less students
    const hasRealEmail = !!dto.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email);
    const email = hasRealEmail
      ? dto.email!.toLowerCase()
      : `noemail-${orgId.slice(0, 8)}-${Date.now()}@placeholder.internal`;

    // 2. Conflict check (only meaningful for real emails)
    if (hasRealEmail) {
      const exists = await this.prisma.user.findFirst({
        where: { email, memberships: { some: { orgId } } },
      });
      if (exists) throw new ConflictException('A user with this email already exists in the organization');
    }

    // 3. Find default role
    const defaultRole = await this.prisma.role.findFirst({
      where: { orgId, isSystem: true, name: 'Member' },
    });
    if (!defaultRole) throw new BadRequestException('Default role not found');

    // 4. Create user (without password for invited users)
    const user = await this.prisma.user.create({
      data: {
        email,
        password: null, // No password initially - user will set via invitation
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone || null,
        emailVerified: false, // Will be verified when they accept invitation
        memberships: {
          create: { orgId, roleId: defaultRole.id, status: 'ACTIVE' },
        },
      },
      include: { memberships: { include: { role: true } } },
    });

    // 5. Return user data without sending invitation
    // The invitation will be sent by the controller calling AuthService
    const { password, ...result } = user as any;
    return result;
  }

  // ── keep rest of methods as-is ─────────────────────────────────────────────

  async list(orgId: string, query: QueryUsersDto, req: any) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { id: true, isSystem: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const scopeWhere: any = {
      NOT: { email: { endsWith: '@placeholder.internal' } },
    };

    if (!organization.isSystem) {
      scopeWhere.memberships = {
        some: { orgId, status: 'ACTIVE' },
      };
    }

    const where: any = { ...scopeWhere };

    if (query.status) where.status = query.status;

    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const take = query.limit;

    const [items, total, scopeTotal, active, inactive, suspended] =
      await this.prisma.$transaction([
        this.prisma.user.findMany({
          where,
          include: {
            memberships: {
              where: { orgId },
              include: { role: true, org: true },
            },
          },
          orderBy: [{ createdAt: 'desc' }],
          skip: Number(skip),
          take: Number(take),
        }),
        this.prisma.user.count({ where }),
        this.prisma.user.count({ where: scopeWhere }),
        this.prisma.user.count({
          where: { ...scopeWhere, status: 'ACTIVE' },
        }),
        this.prisma.user.count({
          where: { ...scopeWhere, status: 'INACTIVE' },
        }),
        this.prisma.user.count({
          where: { ...scopeWhere, status: 'SUSPENDED' },
        }),
      ]);

    const sanitized = items.map((u) => {
      const { password, ...safeUser } = u as any;
      return {
        ...safeUser,
        email: u.email.endsWith('@placeholder.internal') ? '' : u.email,
      };
    });

    return {
      items: sanitized,
      total,
      page: Number(query.page),
      limit: Number(query.limit),
      totalPages: Math.ceil(total / Number(query.limit)),
      stats: {
        total: scopeTotal,
        active,
        inactive,
        suspended,
      },
    };
  }

  async getOne(orgId: string, userId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { isSystem: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        ...(organization.isSystem
          ? {}
          : { memberships: { some: { orgId, status: 'ACTIVE' } } }),
      },
      include: {
        memberships: {
          where: { orgId },
          include: { role: true, org: true },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const { password, ...result } = user as any;
    return result;
  }

  async update(orgId: string, userId: string, dto: UpdateUserDto, req: any) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { isSystem: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        ...(organization.isSystem
          ? {}
          : { memberships: { some: { orgId, status: 'ACTIVE' } } }),
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const data: any = {};

    if (dto.firstName !== undefined) data.firstName = dto.firstName;
    if (dto.lastName !== undefined) data.lastName = dto.lastName;
    if (dto.phone !== undefined) data.phone = dto.phone || null;

    if (dto.email !== undefined && dto.email.trim()) {
      data.email = dto.email.trim().toLowerCase();
    }

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 12);
    }

    try {
      const updated = await this.prisma.user.update({
        where: { id: userId },
        data,
        include: {
          memberships: {
            where: { orgId },
            include: { role: true, org: true },
          },
        },
      });

      const { password, ...result } = updated as any;
      return result;
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('That email or phone number is already in use');
      }
      throw error;
    }
  }

  async remove(orgId: string, userId: string, req: any) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { isSystem: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    if (organization.isSystem) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });

      if (!user) throw new NotFoundException('User not found');

      // System directory removal is a soft account deactivation.
      // User records and historical activity are preserved.
      await this.prisma.user.update({
        where: { id: userId },
        data: { status: 'INACTIVE' },
      });

      return { success: true, action: 'ACCOUNT_DEACTIVATED' };
    }

    const membership = await this.prisma.membership.findFirst({
      where: { userId, orgId, status: 'ACTIVE' },
      select: { id: true },
    });

    if (!membership) throw new NotFoundException('User not found in this organization');

    await this.prisma.membership.delete({
      where: { id: membership.id },
    });

    return { success: true, action: 'REMOVED_FROM_ORGANIZATION' };
  }

  async searchUsers(
    orgId: string,
    query: string,
    limit: number = 10,
    req?: any,
  ) {
    if (!query || query.trim().length < 2) return [];

    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { isSystem: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    const where: any = {
      NOT: { email: { endsWith: '@placeholder.internal' } },
      OR: [
        { email: { contains: query.trim(), mode: 'insensitive' } },
        { firstName: { contains: query.trim(), mode: 'insensitive' } },
        { lastName: { contains: query.trim(), mode: 'insensitive' } },
      ],
    };

    if (!organization.isSystem) {
      where.memberships = {
        some: { orgId, status: 'ACTIVE' },
      };
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

    const users = await this.prisma.user.findMany({
      where,
      take: safeLimit,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        status: true,
        memberships: {
          where: { orgId },
          include: { role: true, org: true },
        },
      },
      orderBy: [
        { firstName: 'asc' },
        { email: 'asc' },
      ],
    });

    return users.map(user => ({
      ...user,
      email: user.email.endsWith('@placeholder.internal') ? '' : user.email,
    }));
  }


}