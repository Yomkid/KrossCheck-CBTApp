import { Injectable, NestMiddleware, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrgContextMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: any, res: any, next: () => void) {
    const user = req.user; // comes from JwtAuthGuard
    if (!user?.id) {
      throw new UnauthorizedException('Invalid user context');
    }

    let membership;

    // ✅ Check if user passed org override
    const orgId = req.headers['x-org-id'] as string | undefined;

    if (orgId) {
      // Ensure user belongs to this org
      membership = await this.prisma.membership.findFirst({
        where: {
          userId: user.id,
          orgId,
        },
        include: {
          org: true,
          role: true,
        },
      });

      if (!membership) {
        throw new ForbiddenException('You are not a member of this organization');
      }
    } else {
      // ✅ Fallback to default org
      membership = await this.prisma.membership.findFirst({
        where: {
          userId: user.id,
          isDefault: true,
        },
        include: {
          org: true,
          role: true,
        },
      });
    }

    if (!membership) {
      // No active org set → user must create or join one first
      req.activeOrg = null;
      return next();
    }

    // Attach to request for easy access
    req.activeOrg = {
      id: membership.org.id,
      name: membership.org.name,
      slug: membership.org.slug,
      role: membership.role.name,
      status: membership.status,
    };

    return next();
  }
}
