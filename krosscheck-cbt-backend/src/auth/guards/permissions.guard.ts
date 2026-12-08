import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import {
  PLATFORM_ONLY_PERMISSION_NAMES,
  SYSTEM_ADMIN_PERMISSION,
} from '../../config/system-permissions.config';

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

    if (!user?.id) {
      throw new ForbiddenException('User not authenticated');
    }

    let membership = request.membership;
    let role = request.activeRole;
    let org = request.activeOrg;

    // Resolve a System Administrator only when no complete
    // organisation context has been established.
    if (!membership || !role || !org) {
      const memberships = await this.prisma.membership.findMany({
        where: {
          userId: user.id,
          status: 'ACTIVE',
          org: { isSystem: true },
        },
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

      membership = memberships.find((item) =>
        item.org?.isSystem === true &&
        item.role?.orgId === item.orgId &&
        item.role?.rolePermissions?.some(
          (rp) =>
            rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
            rp.permission.orgId === null,
        ),
      );

      if (!membership) {
        throw new ForbiddenException('Insufficient permissions');
      }

      role = membership.role;
      org = membership.org;

      request.membership = membership;
      request.activeRole = role;
      request.activeOrg = org;
      request.orgId = org.id;
    }

    // Validate that the active context belongs to this user.
    if (
      membership.userId !== user.id ||
      membership.status !== 'ACTIVE' ||
      membership.orgId !== org.id ||
      membership.roleId !== role.id ||
      role.orgId !== org.id
    ) {
      throw new ForbiddenException('Invalid organisation or role context');
    }

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId: role.id },
      include: { permission: true },
    });

    const isSystemAdmin =
      org.isSystem === true &&
      rolePermissions.some(
        (rp) =>
          rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
          rp.permission.orgId === null,
      );

    // System Platform access requires an explicit global permission.
    if (org.isSystem) {
      if (!isSystemAdmin) {
        throw new ForbiddenException('Insufficient permissions');
      }

      return true;
    }

    // Platform-only permissions must never authorize tenant organisations,
    // including permissions accidentally left in existing database assignments.
    const requestedPlatformPermission = required.find((permission) =>
      PLATFORM_ONLY_PERMISSION_NAMES.has(permission),
    );

    if (requestedPlatformPermission) {
      throw new ForbiddenException(
        'This permission is restricted to the System Platform',
      );
    }

    const granted = new Set(
      rolePermissions
        .filter(
          (rp) =>
            rp.permission.orgId === null ||
            rp.permission.orgId === org.id,
        )
        .map((rp) => rp.permission.name),
    );

    if (!required.every((permission) => granted.has(permission))) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
