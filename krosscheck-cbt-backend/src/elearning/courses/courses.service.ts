import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { PaginationDto } from '../shared/dto/pagination.dto';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async create(createCourseDto: CreateCourseDto) {
    // Check if course with same slug exists in org
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        orgId_slug: {
          orgId: createCourseDto.orgId,
          slug: createCourseDto.slug,
        },
      },
    });

    if (existingCourse) {
      throw new ConflictException('Course with this slug already exists in organization');
    }

    return this.prisma.course.create({
      data: createCourseDto,
      include: {
        org: true,
        modules: true,
        instructors: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async findAll(orgId: string, paginationDto: PaginationDto) {
    const { page, limit, skip } = paginationDto;

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where: { orgId },
        skip,
        take: limit,
        include: {
          modules: {
            orderBy: { order: 'asc' },
          },
          instructors: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          _count: {
            select: {
              enrollments: true,
              modules: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where: { orgId } }),
    ]);

    return {
      data: courses,
      meta: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        org: true,
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
            },
            assignments: true,
            exam: true,
          },
        },
        instructors: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatar: true,
              },
            },
          },
        },
        certificate: true,
        finalExam: true,
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async update(id: string, updateCourseDto: UpdateCourseDto) {
    await this.findOne(id); // Check if exists

    if (updateCourseDto.slug) {
      const existingCourse = await this.prisma.course.findFirst({
        where: {
          orgId: updateCourseDto.orgId,
          slug: updateCourseDto.slug,
          id: { not: id },
        },
      });

      if (existingCourse) {
        throw new ConflictException('Course with this slug already exists in organization');
      }
    }

    return this.prisma.course.update({
      where: { id },
      data: updateCourseDto,
      include: {
        org: true,
        modules: true,
        instructors: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Check if exists

    // Check if there are enrollments
    const enrollments = await this.prisma.courseEnrollment.count({
      where: { courseId: id },
    });

    if (enrollments > 0) {
      throw new ConflictException('Cannot delete course with active enrollments');
    }

    return this.prisma.course.delete({
      where: { id },
    });
  }

  async publishCourse(id: string, userId: string) {
    const course = await this.findOne(id);

    // Check if course has at least one module and one lesson
    const moduleCount = await this.prisma.courseModule.count({
      where: { courseId: id, isPublished: true },
    });

    if (moduleCount === 0) {
      throw new ConflictException('Course must have at least one published module to be published');
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
        updatedBy: userId,
      },
    });
  }

  async getCourseStats(orgId: string) {
    const totalCourses = await this.prisma.course.count({ where: { orgId } });
    const publishedCourses = await this.prisma.course.count({
      where: { orgId, status: 'PUBLISHED' },
    });
    const totalEnrollments = await this.prisma.courseEnrollment.count({
      where: { course: { orgId } },
    });

    return {
      totalCourses,
      publishedCourses,
      draftCourses: totalCourses - publishedCourses,
      totalEnrollments,
    };
  }
}