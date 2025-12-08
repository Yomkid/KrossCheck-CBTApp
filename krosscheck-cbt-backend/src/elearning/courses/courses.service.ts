import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { QueryCoursesDto } from './dto/query-courses.dto'; // You'll need to create this
import { BulkCreateCourseDto } from './dto/bulk-create-course.dto'; // You'll need to create this

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) { }

  // 📌 Create a single course
  async create(orgId: string, userId: string, createCourseDto: CreateCourseDto) {
    const { slug, ...restData } = createCourseDto;

    // Auto-generate slug if not provided
    const courseSlug = slug || this.generateSlug(createCourseDto.title);

    // Check if course with same slug exists in org
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        orgId_slug: {
          orgId,
          slug: courseSlug,
        },
      },
    });

    if (existingCourse) {
      // If slug exists, add timestamp to make it unique
      const uniqueSlug = `${courseSlug}-${Date.now()}`;
      return this.createCourseWithSlug(orgId, userId, restData, uniqueSlug);
    }

    return this.createCourseWithSlug(orgId, userId, restData, courseSlug);
  }

  private async createCourseWithSlug(orgId: string, userId: string, data: any, slug: string) {
    return this.prisma.course.create({
      data: {
        ...data,
        slug,
        orgId,
        createdBy: userId,
        updatedBy: userId,
        status: data.status || 'DRAFT',
        price: data.price !== undefined ? data.price : null,
      },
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


  // 📌 Bulk create courses
  async bulkCreate(orgId: string, userId: string, bulkCreateDto: BulkCreateCourseDto) {
    const courses = bulkCreateDto.courses.map(course => {
      const slug = course.slug || this.generateSlug(course.title);
      return {
        ...course,
        slug,
        orgId,
        createdBy: userId,
        updatedBy: userId,
        status: course.status || 'DRAFT',
      };
    });

    // Check for duplicate slugs
    const slugs = courses.map(c => c.slug);
    const existingCourses = await this.prisma.course.findMany({
      where: {
        orgId,
        slug: { in: slugs },
      },
      select: { slug: true },
    });

    if (existingCourses.length > 0) {
      throw new ConflictException(`Courses with these slugs already exist: ${existingCourses.map(ec => ec.slug).join(', ')}`);
    }

    const createdCourses = await Promise.all(
      courses.map(courseData =>
        this.prisma.course.create({
          data: courseData,
          include: {
            org: true,
          },
        })
      )
    );

    return {
      count: createdCourses.length,
      courses: createdCourses,
    };
  }

  // 📌 Get single course
  async getOne(orgId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        orgId, // Ensure course belongs to org
      },
      include: {
        org: true,
        modules: {
          where: { isPublished: true },
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { order: 'asc' },
            },
            assignments: {
              // where: { isPublished: true },
            },
            exam: {
              // where: { isPublished: true },
            },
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
      throw new NotFoundException(`Course with ID ${courseId} not found in organization ${orgId}`);
    }

    return course;
  }

  // 📌 Update course
  async update(orgId: string, courseId: string, userId: string, updateCourseDto: UpdateCourseDto) {
    // Check if course exists in org
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!existingCourse) {
      throw new NotFoundException(`Course with ID ${courseId} not found in organization ${orgId}`);
    }

    if (updateCourseDto.slug) {
      const duplicateCourse = await this.prisma.course.findFirst({
        where: {
          orgId,
          slug: updateCourseDto.slug,
          id: { not: courseId },
        },
      });

      if (duplicateCourse) {
        throw new ConflictException('Course with this slug already exists in organization');
      }
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        ...updateCourseDto,
        updatedBy: userId,
      },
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

  // 📌 Delete course
  async remove(orgId: string, courseId: string, userId: string) {
    // Check if course exists in org
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!existingCourse) {
      throw new NotFoundException(`Course with ID ${courseId} not found in organization ${orgId}`);
    }

    // Check if there are enrollments
    const enrollments = await this.prisma.courseEnrollment.count({
      where: { courseId },
    });

    if (enrollments > 0) {
      throw new ConflictException('Cannot delete course with active enrollments');
    }

    return this.prisma.course.delete({
      where: { id: courseId },
    });
  }

  // 📌 Publish course
  async publishCourse(orgId: string, courseId: string, userId: string) {
    const course = await this.getOne(orgId, courseId);

    // Check if course has at least one published module
    const moduleCount = await this.prisma.courseModule.count({
      where: {
        courseId,
        isPublished: true,
      },
    });

    if (moduleCount === 0) {
      throw new ConflictException('Course must have at least one published module to be published');
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
        updatedBy: userId,
      },
    });
  }

  // Fix the getCourseStats method - remove or fix the groupBy
  async getCourseStats(orgId: string) {
    const [
      totalCourses,
      publishedCourses,
      totalEnrollments,
      // Remove the coursesByCategory groupBy since 'category' doesn't exist in Course model
    ] = await Promise.all([
      this.prisma.course.count({ where: { orgId } }),
      this.prisma.course.count({
        where: { orgId, status: 'PUBLISHED' },
      }),
      this.prisma.courseEnrollment.count({
        where: { course: { orgId } },
      }),
    ]);

    // Instead of groupBy, you can get counts by status
    const coursesByStatus = await this.prisma.course.groupBy({
      by: ['status'], // This field exists in your model
      where: { orgId },
      _count: true,
    });

    // Get counts by level (if you want)
    const coursesByLevel = await this.prisma.course.groupBy({
      by: ['level'], // This field exists in your model
      where: {
        orgId,
        level: { not: null }
      },
      _count: true,
    });

    return {
      totalCourses,
      publishedCourses,
      draftCourses: totalCourses - publishedCourses,
      totalEnrollments,
      averageEnrollments: totalEnrollments / (totalCourses || 1),
      coursesByStatus,
      coursesByLevel,
    };
  }

  // Fix the getPublicCourse method
  async getPublicCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        status: 'PUBLISHED',
      },
      include: {
        org: {
          select: {
            id: true,
            name: true,
            logo: true,
          },
        },
        modules: {
          where: { isPublished: true },
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { order: 'asc' },
              select: {
                id: true,
                title: true,
                // Note: Lesson model doesn't have 'description' field
                // It has 'type' and 'contentId' instead
                type: true,
                duration: true,
                order: true,
                content: { // Include the content if needed
                  select: {
                    title: true,
                    body: true,
                  }
                },
              },
            },
            _count: {
              select: {
                lessons: true,
                assignments: true,
              },
            },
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
                // Note: User model doesn't have 'bio' field
                // It has firstName, lastName, email, avatar only
              },
            },
          },
        },
        reviews: {
          // Note: CourseReview model doesn't have 'isPublished' field
          // Remove the where clause
          take: 10,
          orderBy: { createdAt: 'desc' },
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
            reviews: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Published course with ID ${courseId} not found`);
    }

    return course;
  }

  // Fix the list method to use proper filtering
  async list(orgId: string, query: QueryCoursesDto) {
    const {
      page = 1,
      limit = 10,
      skip = 0,
      search,
      status,
      level, // Add this based on your model
      sortBy = 'createdAt',
      sortOrder = 'desc',
      ...otherFilters
    } = query;

    const where: any = { orgId };

    // Add search filter
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        // No 'code' field in Course model, remove this
      ];
    }

    // Add status filter (exists in model)
    if (status) {
      where.status = status;
    }

    // Add level filter (exists in model)
    if (level) {
      where.level = level;
    }

    // Add other filters that exist in Course model
    const validCourseFields = ['price', 'duration']; // Fields that exist in Course model
    Object.keys(otherFilters).forEach(key => {
      if (otherFilters[key] !== undefined && validCourseFields.includes(key)) {
        where[key] = otherFilters[key];
      }
    });

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip: skip || (page - 1) * limit,
        take: limit,
        include: {
          modules: {
            where: { isPublished: true },
            orderBy: { order: 'asc' },
            take: 1,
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
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      items: courses,
      meta: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // 📌 Get public courses list
  async getPublicCourses() {
    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where: { status: 'PUBLISHED' },
        take: 20,
        orderBy: { publishedAt: 'desc' },
        include: {
          org: {
            select: {
              id: true,
              name: true,
              logo: true,
            },
          },
          instructors: {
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
              reviews: true,
            },
          },
        },
      }),
      this.prisma.course.count({ where: { status: 'PUBLISHED' } }),
    ]);

    return {
      items: courses,
      total,
    };
  }

  // Helper method to generate slug from title
  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/--+/g, '-')
      .trim();
  }
}