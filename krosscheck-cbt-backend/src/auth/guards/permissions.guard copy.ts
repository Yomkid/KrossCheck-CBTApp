// src/auth/guards/permissions.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const request = ctx.switchToHttp().getRequest();

    const required: string[] = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (!required || required.length === 0) {
      return true;
    }

    const user = request.user;
    const role = request.activeRole;
    const org = request.activeOrg;

    if (!user || !role || !org) {
      throw new ForbiddenException('Missing org/role context');
    }

    // ✅ Use the isSystem flag from the role model
    // System roles (like System Administrator) bypass all permission checks
    if (role.isSystem === true) {
      return true;
    }

    // For non-system roles, check permissions
    const rolePerms = await this.prisma.rolePermission.findMany({
      where: { roleId: role.id },
      include: { permission: true },
    });

    const names = new Set(rolePerms.map(rp => rp.permission.name));

    const ok = required.every(p => names.has(p));
    if (!ok) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}