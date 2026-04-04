// src/auth/guards/org-context.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrgContextGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Invalid user context');
    }

    // Get orgId from URL params, query, headers, or user's active org
    let orgId = request.params.orgId || 
                request.query.orgId || 
                request.headers['x-org-id'] || 
                user?.activeOrgId;

    let membership;

    if (orgId) {
      // Validate membership in the requested org
      membership = await this.prisma.membership.findFirst({
        where: { userId: user.id, orgId },
        include: { org: true, role: true },
      });

      if (!membership) {
        throw new BadRequestException('Organization not found or not a member');
      }
    } else {
      // Fallback: look for default org
      membership = await this.prisma.membership.findFirst({
        where: { userId: user.id, isDefault: true },
        include: { org: true, role: true },
      });

      // If no default org, auto-assign the first one
      if (!membership) {
        const firstMembership = await this.prisma.membership.findFirst({
          where: { userId: user.id },
          include: { org: true, role: true },
        });

        if (!firstMembership) {
          throw new BadRequestException(
            'Organization not found (user is not in any org)',
          );
        }

        // Mark it as default
        await this.prisma.membership.update({
          where: { id: firstMembership.id },
          data: { isDefault: true },
        });

        membership = firstMembership;
      }
    }

    // ✅ Set orgId on request
    request.orgId = membership.org.id;
    
    // Attach context
    request.activeOrg = membership.org;
    request.activeRole = membership.role;
    request.membership = membership;
    
    // ✅ Set System Admin flag for easy checking
    if (membership.role.name === 'System Administrator') {
      request.isSystemAdmin = true;
      request.user.isSystemAdmin = true;
    }

    return true;
  }
}