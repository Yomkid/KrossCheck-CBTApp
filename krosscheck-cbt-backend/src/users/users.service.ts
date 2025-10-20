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
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) { }

  async list(orgId: string, query: QueryUsersDto, req: any) {
    const where: any = {};

    // Check if current user's org is system org
    const currentUserOrg = await this.prisma.organization.findUnique({
      where: { id: orgId }
    });

    // If system org, show all users. Otherwise, show only org members
    if (!currentUserOrg?.isSystem) {
      where.memberships = {
        some: {
          orgId,
          status: 'ACTIVE'
        }
      };
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Convert to numbers explicitly
    const skip = (query.page - 1) * query.limit;
    const take = query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: {
          memberships: {
            include: {
              role: true,
              org: true
            }
          }
        },
        orderBy: [{ createdAt: 'desc' }],
        skip: Number(skip), // Convert to number
        take: Number(take), // Convert to number
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items,
      total,
      page: Number(query.page),
      limit: Number(query.limit),
      totalPages: Math.ceil(total / Number(query.limit)),
    };
  }

  async create(orgId: string, dto: CreateUserDto, req: any) {
    const existingUser = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
        memberships: {
          some: { orgId }
        }
      },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists in organization');
    }

    // Find default role for the organization
    const defaultRole = await this.prisma.role.findFirst({
      where: {
        orgId,
        isSystem: true,
        name: 'Member'
      }
    });

    if (!defaultRole) {
      throw new BadRequestException('Default role not found in organization');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        memberships: {
          create: {
            orgId,
            roleId: defaultRole.id,
            status: 'ACTIVE'
          }
        }
      },
      include: {
        memberships: {
          include: {
            role: true
          }
        }
      }
    });

    const { password, ...result } = user;
    return result;
  }

  async getOne(orgId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        memberships: {
          some: {
            orgId,
            status: 'ACTIVE'
          }
        }
      },
      include: {
        memberships: {
          where: { orgId },
          include: {
            role: true
          }
        }
      },
    });

    if (!user) {
      throw new NotFoundException('User not found in this organization');
    }

    const { password, ...result } = user;
    return result;
  }

  async update(orgId: string, userId: string, dto: UpdateUserDto, req: any) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        memberships: {
          some: {
            orgId,
            status: 'ACTIVE'
          }
        }
      },
    });

    if (!user) {
      throw new NotFoundException('User not found in this organization');
    }

    let hashedPassword: string | undefined;
    if (dto.password) {
      hashedPassword = await bcrypt.hash(dto.password, 12);
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: dto.email,
        ...(hashedPassword && { password: hashedPassword }),
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
      include: {
        memberships: {
          where: { orgId },
          include: {
            role: true
          }
        }
      }
    });

    const { password, ...result } = updated;
    return result;
  }

  async remove(orgId: string, userId: string, req: any) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        memberships: {
          some: {
            orgId,
            status: 'ACTIVE'
          }
        }
      },
    });

    if (!user) {
      throw new NotFoundException('User not found in this organization');
    }

    // Remove membership instead of deleting user
    await this.prisma.membership.deleteMany({
      where: {
        userId,
        orgId
      }
    });

    return { success: true };
  }
}