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

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // ✅ First, check if user has org context (from OrgContextGuard)
    const role = request.activeRole;
    const org = request.activeOrg;

    // ✅ If we have org context, use the existing logic
    if (role && org) {
      // System roles bypass all permission checks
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

    // ✅ No org context - check permissions directly (for global routes)
    
    // 1. Check if user has system admin role (bypass all checks)
    const systemMembership = await this.prisma.membership.findFirst({
      where: {
        userId: user.id,
        org: { isSystem: true },
        role: { isSystem: true },
      },
      include: {
        org: true,
        role: true,
      },
    });

    if (systemMembership) {
      // Set the context for this request
      request.activeRole = systemMembership.role;
      request.activeOrg = systemMembership.org;
      request.membership = systemMembership;
      return true;
    }

    // 2. Check all memberships for the required permissions
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id },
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

    // Check if any membership gives the required permissions
    for (const membership of memberships) {
      const rolePerms = membership.role?.rolePermissions || [];
      const names = new Set(rolePerms.map(rp => rp.permission.name));
      const hasAllRequired = required.every(p => names.has(p));

      if (hasAllRequired) {
        // Set the context for this request
        request.activeRole = membership.role;
        request.activeOrg = membership.org;  // ✅ Fixed: membership.org is available
        request.membership = membership;
        return true;
      }
    }

    // 3. Check if user has any system-level permission that grants access
    // Check if user has any permission through any role that matches
    const allRolePermissions = await this.prisma.rolePermission.findMany({
      where: {
        role: {
          memberships: {
            some: { userId: user.id },
          },
        },
      },
      include: { permission: true },
    });

    const permNames = new Set(allRolePermissions.map(rp => rp.permission.name));
    const hasAllRequired = required.every(p => permNames.has(p));

    if (hasAllRequired) {
      return true;
    }

    throw new ForbiddenException('Insufficient permissions');
  }
}