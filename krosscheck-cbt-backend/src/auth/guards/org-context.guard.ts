import { SYSTEM_ADMIN_PERMISSION } from '../../config/system-permissions.config';
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrgContextGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.id) {
      throw new UnauthorizedException('Invalid user context');
    }

    const orgId =
      request.params.orgId ||
      request.query.orgId ||
      request.headers['x-org-id'] ||
      user.activeOrgId;

    const include = {
      org: true,
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    };

    let membership;

    if (orgId) {
      membership = await this.prisma.membership.findFirst({
        where: {
          userId: user.id,
          orgId,
          status: 'ACTIVE',
        },
        include,
      });

      if (!membership) {
        throw new ForbiddenException(
          'You do not have an active membership in this organisation',
        );
      }
    } else {
      const memberships = await this.prisma.membership.findMany({
        where: {
          userId: user.id,
          status: 'ACTIVE',
        },
        include,
        orderBy: [
          { isDefault: 'desc' },
          { joinedAt: 'asc' },
        ],
      });

      membership = memberships[0];

      if (!membership) {
        throw new BadRequestException(
          'Organisation not found (user is not in any active organisation)',
        );
      }
    }

    if (!membership.org || !membership.role) {
      throw new ForbiddenException(
        'Invalid organisation membership configuration',
      );
    }

    // Every role must belong to the organisation of its membership.
    if (membership.role.orgId !== membership.org.id) {
      throw new ForbiddenException(
        'The assigned role does not belong to this organisation',
      );
    }

    // System Platform membership is reserved for explicitly authorised
    // System Administrators. A generic isSystem role flag is insufficient.
    if (membership.org.isSystem) {
      const isSystemAdmin =
        membership.role.rolePermissions.some(
          (rp) =>
            rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
            rp.permission.orgId === null,
        );

      if (!isSystemAdmin) {
        throw new ForbiddenException(
          'You are not authorised to access the System Platform organisation',
        );
      }
    }

    request.orgId = membership.org.id;
    request.activeOrg = membership.org;
    request.activeRole = membership.role;
    request.membership = membership;

    return true;
  }
}
