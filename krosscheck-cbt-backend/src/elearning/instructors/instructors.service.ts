import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AddCourseInstructorDto, UpdateCourseInstructorDto, SearchOrgMembersDto } from './dto/instructor.dto';

@Injectable()
export class InstructorsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get available roles for course instructor assignment
   * Returns all roles in the org (including system roles)
   */
  async getAvailableRoles(orgId: string) {
    const roles = await this.prisma.role.findMany({
      where: {
        OR: [
          { orgId: null }, // System roles
          { orgId: orgId }  // Org-specific roles
        ]
      },
      select: {
        id: true,
        name: true,
        description: true,
        isSystem: true,
      },
      orderBy: { name: 'asc' },
    });

    return roles;
  }

  /**
   * Search organization members (for instructor picker)
   */
  async searchOrgMembers(orgId: string, query: SearchOrgMembersDto) {
    const { search, role, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      orgId,
      status: 'ACTIVE',
      user: {},
    };

    if (search) {
      where.user.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (role) {
      where.role = { name: role };
    }

    const [members, total] = await Promise.all([
      this.prisma.membership.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          role: {
            select: {
              name: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { joinedAt: 'desc' },
      }),
      this.prisma.membership.count({ where }),
    ]);

    return {
      data: members.map(m => ({
        id: m.id,
        userId: m.userId,
        email: m.user.email,
        firstName: m.user.firstName,
        lastName: m.user.lastName,
        avatar: m.user.avatar,
        orgRole: m.role.name,
        joinedAt: m.joinedAt,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get all instructors for a course
   */
  async getCourseInstructors(courseId: string, orgId: string) {
    // Verify course exists in this org
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    const instructors = await this.prisma.courseInstructor.findMany({
      where: { courseId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        role: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
      orderBy: { assignedAt: 'asc' },
    });

    // Transform to include role name
    return instructors.map(instructor => ({
      id: instructor.id,
      courseId: instructor.courseId,
      userId: instructor.userId,
      roleId: instructor.roleId,
      roleName: instructor.role.name,
      assignedAt: instructor.assignedAt,
      user: instructor.user,
    }));
  }

  /**
   * Add an instructor to a course
   */
  async addInstructor(
    courseId: string,
    dto: AddCourseInstructorDto,
    currentUserId: string,
    orgId: string,
  ) {
    // Verify course exists
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    // Check if user is an active member of this org
    const membership = await this.prisma.membership.findFirst({
      where: { userId: dto.userId, orgId, status: 'ACTIVE' },
    });
    if (!membership) {
      throw new BadRequestException(
        'User is not a member of this organization. Add them as a member first.',
      );
    }

    // Verify the role exists in this org (or is a system role)
    const role = await this.prisma.role.findFirst({
      where: {
        id: dto.roleId,
        OR: [
          { orgId: null },
          { orgId: orgId }
        ]
      },
    });
    if (!role) {
      throw new BadRequestException('Invalid role');
    }

    // Check if already a course instructor
    const existing = await this.prisma.courseInstructor.findFirst({
      where: { courseId, userId: dto.userId },
    });
    if (existing) {
      throw new BadRequestException('User is already an instructor on this course');
    }

    // Create the course instructor
    const instructor = await this.prisma.courseInstructor.create({
      data: {
        courseId,
        userId: dto.userId,
        roleId: dto.roleId,
        assignedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      id: instructor.id,
      courseId: instructor.courseId,
      userId: instructor.userId,
      roleId: instructor.roleId,
      roleName: instructor.role.name,
      assignedAt: instructor.assignedAt,
      user: instructor.user,
    };
  }

  /**
   * Update an instructor's role
   */
  async updateInstructorRole(
    courseId: string,
    userId: string,
    dto: UpdateCourseInstructorDto,
    orgId: string,
  ) {
    // Verify course exists
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    // Find the instructor
    const instructor = await this.prisma.courseInstructor.findFirst({
      where: { courseId, userId },
      include: {
        role: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
    if (!instructor) {
      throw new NotFoundException('Instructor not found on this course');
    }

    // Update role if provided
    if (dto.roleId) {
      // Verify new role exists
      const newRole = await this.prisma.role.findFirst({
        where: {
          id: dto.roleId,
          OR: [
            { orgId: null },
            { orgId: orgId }
          ]
        },
      });
      if (!newRole) {
        throw new BadRequestException('Invalid role');
      }

      const updated = await this.prisma.courseInstructor.update({
        where: { id: instructor.id },
        data: { roleId: dto.roleId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return {
        id: updated.id,
        courseId: updated.courseId,
        userId: updated.userId,
        roleId: updated.roleId,
        roleName: updated.role.name,
        assignedAt: updated.assignedAt,
        user: updated.user,
      };
    }

    // Return unchanged if no role update
    return {
      id: instructor.id,
      courseId: instructor.courseId,
      userId: instructor.userId,
      roleId: instructor.roleId,
      roleName: instructor.role.name,
      assignedAt: instructor.assignedAt,
      user: instructor.user,
    };
  }

  /**
   * Remove an instructor from a course
   */
  async removeInstructor(
    courseId: string,
    userId: string,
    orgId: string,
  ) {
    // Verify course exists
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    // Find the instructor
    const instructor = await this.prisma.courseInstructor.findFirst({
      where: { courseId, userId },
    });
    if (!instructor) {
      throw new NotFoundException('Instructor not found on this course');
    }

    // Delete the instructor
    await this.prisma.courseInstructor.delete({
      where: { id: instructor.id },
    });

    return { message: 'Instructor removed successfully' };
  }
}