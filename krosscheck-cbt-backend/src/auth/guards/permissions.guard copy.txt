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

    // route-level metadata
    const required: string[] = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (!required || required.length === 0) {
      // no specific permission required
      return true;
    }

    const user = request.user;          // from JwtAuthGuard
    const role = request.activeRole;    // from OrgContextGuard
    const org  = request.activeOrg;     // from OrgContextGuard

    if (!user || !role || !org) {
      throw new ForbiddenException('Missing org/role context');
    }

    // fetch permissions granted to this role
    const rolePerms = await this.prisma.rolePermission.findMany({
      where: { roleId: role.id },
      include: { permission: true },
    });

    const names = new Set(rolePerms.map(rp => rp.permission.name));

    // AND logic: must have all requested permissions
    const ok = required.every(p => names.has(p));
    if (!ok) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
