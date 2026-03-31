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
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private jwt: JwtService,
  ) {}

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

    // 4. Create user
    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        // Admin-created users bypass the email verification gate.
        // They are trusted because an org admin explicitly added them.
        emailVerified: true,
        memberships: {
          create: { orgId, roleId: defaultRole.id, status: 'ACTIVE' },
        },
      },
      include: { memberships: { include: { role: true } } },
    });

    // 5. Optionally send invite email
    if (dto.sendInvite && hasRealEmail) {
      const inviteToken = this.jwt.sign(
        { sub: user.id, email, purpose: 'set_password' },
        { expiresIn: '7d' },
      );
      // You'll need a matching mail template / method
      await this.mail.sendInvite(email, inviteToken, {
        firstName: dto.firstName ?? '',
        lastName: dto.lastName ?? '',
      });
    }

    const { password, ...result } = user as any;
    return result;
  }

  // ── keep rest of methods as-is ─────────────────────────────────────────────

  async list(orgId: string, query: QueryUsersDto, req: any) {
    const where: any = {};

    const currentUserOrg = await this.prisma.organization.findUnique({ where: { id: orgId } });
    if (!currentUserOrg?.isSystem) {
      where.memberships = { some: { orgId, status: 'ACTIVE' } };
    }

    // Exclude placeholder emails from search results
    where.NOT = { email: { endsWith: '@placeholder.internal' } };

    if (query.status) where.status = query.status;

    if (query.search) {
      where.OR = [
        { email:      { contains: query.search, mode: 'insensitive' } },
        { firstName:  { contains: query.search, mode: 'insensitive' } },
        { lastName:   { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const take = query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: { memberships: { include: { role: true, org: true } } },
        orderBy: [{ createdAt: 'desc' }],
        skip: Number(skip),
        take:  Number(take),
      }),
      this.prisma.user.count({ where }),
    ]);

    // Replace placeholder emails with empty string before sending to client
    const sanitized = items.map(u => ({
      ...u,
      email: u.email.endsWith('@placeholder.internal') ? '' : u.email,
    }));

    return {
      items: sanitized,
      total,
      page:       Number(query.page),
      limit:      Number(query.limit),
      totalPages: Math.ceil(total / Number(query.limit)),
    };
  }

  async getOne(orgId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, memberships: { some: { orgId, status: 'ACTIVE' } } },
      include: { memberships: { where: { orgId }, include: { role: true } } },
    });
    if (!user) throw new NotFoundException('User not found');
    const { password, ...result } = user as any;
    return result;
  }

  async update(orgId: string, userId: string, dto: UpdateUserDto, req: any) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, memberships: { some: { orgId, status: 'ACTIVE' } } },
    });
    if (!user) throw new NotFoundException('User not found');

    const data: any = {
      firstName: dto.firstName,
      lastName:  dto.lastName,
      phone:     dto.phone,
    };
    if (dto.email) data.email = dto.email.toLowerCase();
    if (dto.password) data.password = await bcrypt.hash(dto.password, 12);

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
      include: { memberships: { where: { orgId }, include: { role: true } } },
    });
    const { password, ...result } = updated as any;
    return result;
  }

  async remove(orgId: string, userId: string, req: any) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, memberships: { some: { orgId, status: 'ACTIVE' } } },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.membership.deleteMany({ where: { userId, orgId } });
    return { success: true };
  }
}