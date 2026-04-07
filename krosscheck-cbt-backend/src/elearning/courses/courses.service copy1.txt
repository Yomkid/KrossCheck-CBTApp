import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseFilterDto,
  CourseStatus,
  CourseLevel,
  AddInstructorDto,
} from './dto/course.dto';
import { slugify, generateUniqueSlug } from '../shared/utils';

@Injectable()
export class CourseService {
  constructor(private prisma: PrismaService) { }

  async createCourse(data: CreateCourseDto, userId: string, orgId: string) {
    // Generate unique slug
    const existingSlugs = await this.prisma.course.findMany({
      where: { orgId },
      select: { slug: true },
    }).then(courses => courses.map(c => c.slug));

    const slug = generateUniqueSlug(data.title, existingSlugs);

    const course = await this.prisma.course.create({
      data: {
        title: data.title,
        description: data.description,
        thumbnail: data.thumbnail,
        level: data.level,
        duration: data.duration,
        price: data.price,
        status: data.status || CourseStatus.DRAFT,
        certificateId: data.certificateId,
        finalExamId: data.finalExamId,
        slug, // Use generated slug
        orgId,
        createdBy: userId,
        isFeatured: data.isFeatured || false,
        isPrivate: data.isPrivate || false,
        enrollmentLimit: data.enrollmentLimit,
        accessDuration: data.accessDuration,
      },
    });

    // Add categories if provided
    if (data.categoryIds && data.categoryIds.length > 0) {
      await this.updateCategories(course.id, data.categoryIds, orgId);
    }

    // Add tags if provided
    if (data.tagIds && data.tagIds.length > 0) {
      await this.updateTags(course.id, data.tagIds, orgId);
    }

    // Add creator as instructor
    await this.prisma.courseInstructor.create({
      data: {
        courseId: course.id,
        userId,
        role: 'CREATOR',
      },
    });

    return this.getCourse(course.id, userId, orgId);
  }

  async getCourses(filter: CourseFilterDto, userId: string, orgId: string) {
    const where: any = {
      orgId,
    };

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.level) {
      where.level = filter.level;
    }

    if (filter.featured !== undefined) {
      where.isFeatured = filter.featured;
    }

    if (filter.private !== undefined) {
      where.isPrivate = filter.private;
    }

    if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
      where.price = {};
      if (filter.minPrice !== undefined) {
        where.price.gte = filter.minPrice;
      }
      if (filter.maxPrice !== undefined) {
        where.price.lte = filter.maxPrice;
      }
    }

    if (filter.categoryId) {
      where.categories = {
        some: {
          categoryId: filter.categoryId,
        },
      };
    }

    if (filter.tagId) {
      where.tags = {
        some: {
          tagId: filter.tagId,
        },
      };
    }

    if (filter.instructorId) {
      where.instructors = {
        some: {
          userId: filter.instructorId,
        },
      };
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const page = filter.page || 1;
    const limit = filter.limit || 10;
    const skip = (page - 1) * limit;

    // Get courses with relations
    const courses = await this.prisma.course.findMany({
      where,
      include: {
        categories: {
          include: {
            category: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        instructors: {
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
          },
        },
        // Get counts separately since _count might not be in type
        enrollments: {
          select: { id: true },
        },
        modules: {
          include: {
            lessons: true, // lessons are here
          },
        },
        reviews: {
          select: { id: true },
        },
      },
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    });

    const total = await this.prisma.course.count({ where });

    // Enrich with stats manually
    const enrichedCourses = await Promise.all(
      courses.map(async (course) => {
        // Get counts manually
        const [
          enrollmentCount,
          lessonCount,
          reviewCount,
        ] = await Promise.all([
          this.prisma.courseEnrollment.count({ where: { courseId: course.id } }),
          this.prisma.lesson.count({ where: { module: { courseId: course.id } } }),
          this.prisma.courseReview.count({ where: { courseId: course.id } }),
        ]);

        // Get average rating
        const reviews = await this.prisma.courseReview.findMany({
          where: { courseId: course.id },
          select: { rating: true },
        });

        const averageRating = reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : null;

        return {
          ...course,
          categories: course.categories.map(c => c.category),
          tags: course.tags.map(t => t.tag),
          totalStudents: enrollmentCount,
          totalLessons: lessonCount,
          totalReviews: reviewCount,
          averageRating,
        };
      })
    );

    return {
      data: enrichedCourses,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getCourse(id: string, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        orgId,
      },
      include: {
        categories: {
          include: {
            category: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        instructors: {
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
          },
        },
        modules: {
          include: {
            lessons: { // LESSONS ARE HERE, inside modules
              orderBy: {
                order: 'asc',
              },
            },
            assignments: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
        certificate: true,
        finalExam: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    // Check if user is enrolled if course is private
    if (course.isPrivate) {
      const enrollment = await this.prisma.courseEnrollment.findFirst({
        where: {
          courseId: id,
          userId,
          status: 'ACTIVE',
        },
      });

      if (!enrollment) {
        const isInstructor = await this.prisma.courseInstructor.findFirst({
          where: {
            courseId: id,
            userId,
          },
        });

        if (!isInstructor) {
          throw new ForbiddenException('This is a private course');
        }
      }
    }

    // Get counts manually
    const [
      enrollmentCount,
      lessonCount,
      reviewCount,
    ] = await Promise.all([
      this.prisma.courseEnrollment.count({ where: { courseId: id } }),
      this.prisma.lesson.count({ where: { module: { courseId: id } } }),
      this.prisma.courseReview.count({ where: { courseId: id } }),
    ]);

    // Get average rating
    const reviews = await this.prisma.courseReview.findMany({
      where: { courseId: id },
      select: { rating: true },
    });

    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;

    return {
      ...course,
      categories: course.categories.map(c => c.category),
      tags: course.tags.map(t => t.tag),
      totalStudents: enrollmentCount,
      totalLessons: lessonCount,
      totalReviews: reviewCount,
      averageRating,
    };
  }

  async updateCourse(id: string, data: UpdateCourseDto, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    // Check if user is instructor or admin
    const isInstructor = await this.prisma.courseInstructor.findFirst({
      where: {
        courseId: id,
        userId,
      },
    });

    if (!isInstructor) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('You are not authorized to update this course');
      }
    }

    const updateData: any = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
      // Update slug if title changed
      if (data.title !== course.title) {
        const existingSlugs = await this.prisma.course.findMany({
          where: { orgId },
          select: { slug: true },
        }).then(courses => courses.map(c => c.slug));

        updateData.slug = generateUniqueSlug(data.title, existingSlugs);
      }
    }

    if (data.description !== undefined) updateData.description = data.description;
    if (data.thumbnail !== undefined) updateData.thumbnail = data.thumbnail;
    if (data.level !== undefined) updateData.level = data.level;
    if (data.duration !== undefined) updateData.duration = data.duration;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.certificateId !== undefined) updateData.certificateId = data.certificateId;
    if (data.isFeatured !== undefined) updateData.isFeatured = data.isFeatured;

    updateData.updatedBy = userId;

    const updatedCourse = await this.prisma.course.update({
      where: { id },
      data: updateData,
    });

    // Update categories if provided
    if (data.categoryIds) {
      await this.updateCategories(id, data.categoryIds, orgId);
    }

    // Update tags if provided
    if (data.tagIds) {
      await this.updateTags(id, data.tagIds, orgId);
    }

    return this.getCourse(id, userId, orgId);
  }

  async deleteCourse(id: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    // Check if course has enrollments
    const enrollmentCount = await this.prisma.courseEnrollment.count({
      where: { courseId: id },
    });

    if (enrollmentCount > 0) {
      throw new BadRequestException('Cannot delete course with active enrollments');
    }

    await this.prisma.course.delete({
      where: { id },
    });

    return { message: 'Course deleted successfully' };
  }

  async publishCourse(id: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    if (course.status === CourseStatus.PUBLISHED) {
      throw new BadRequestException('Course is already published');
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        status: CourseStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  async addInstructor(courseId: string, data: AddInstructorDto, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Check if user is already an instructor
    const existingInstructor = await this.prisma.courseInstructor.findFirst({
      where: {
        courseId,
        userId: data.userId,
      },
    });

    if (existingInstructor) {
      throw new BadRequestException('User is already an instructor for this course');
    }

    return this.prisma.courseInstructor.create({
      data: {
        courseId,
        userId: data.userId,
        role: data.role || 'INSTRUCTOR',
      },
    });
  }

  async removeInstructor(courseId: string, instructorId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Don't allow removing the creator
    const instructor = await this.prisma.courseInstructor.findFirst({
      where: {
        courseId,
        userId: instructorId,
        role: 'CREATOR',
      },
    });

    if (instructor) {
      throw new BadRequestException('Cannot remove the course creator');
    }

    await this.prisma.courseInstructor.deleteMany({
      where: {
        courseId,
        userId: instructorId,
      },
    });

    return { message: 'Instructor removed successfully' };
  }

  async updateCategories(courseId: string, categoryIds: string[], orgId: string) {
    // Remove existing categories
    await this.prisma.courseCategoryAssignment.deleteMany({
      where: {
        courseId,
      },
    });

    // Add new categories
    if (categoryIds.length > 0) {
      const assignments = categoryIds.map(categoryId => ({
        courseId,
        categoryId,
      }));

      await this.prisma.courseCategoryAssignment.createMany({
        data: assignments,
      });
    }
  }

  async updateTags(courseId: string, tagIds: string[], orgId: string) {
    // Remove existing tags
    await this.prisma.courseTagAssignment.deleteMany({
      where: {
        courseId,
      },
    });

    // Add new tags
    if (tagIds.length > 0) {
      const assignments = tagIds.map(tagId => ({
        courseId,
        tagId,
      }));

      await this.prisma.courseTagAssignment.createMany({
        data: assignments,
      });
    }
  }

  async getCourseProgress(courseId: string, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
      include: {
        modules: {
          include: {
            lessons: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Check enrollment
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId,
        },
      },
      include: {
        progressLogs: true,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    // Get total lessons
    const totalLessons = await this.prisma.lesson.count({
      where: {
        module: {
          courseId,
        },
      },
    });

    const completedLessons = enrollment.progressLogs.filter(log => log.completed).length;
    const progress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

    return {
      courseId,
      userId,
      progress: Math.round(progress * 100) / 100,
      completedLessons,
      totalLessons,
      enrollmentStatus: enrollment.status,
      startedAt: enrollment.startedAt,
      completedAt: enrollment.completedAt,
      modules: await Promise.all(
        course.modules.map(async (module) => {
          const lessons = await this.prisma.lesson.findMany({
            where: { moduleId: module.id },
            select: { id: true, title: true },
          });

          return {
            id: module.id,
            title: module.title,
            lessons: lessons.map(lesson => ({
              id: lesson.id,
              title: lesson.title,
              completed: enrollment.progressLogs.some(
                log => log.lessonId === lesson.id && log.completed
              ),
            })),
          };
        })
      ),
    };
  }

  async getCourseStatistics(courseId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Get enrollments with their details
    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: { courseId },
    });

    const reviews = await this.prisma.courseReview.findMany({
      where: { courseId },
    });

    const totalEnrollments = enrollments.length;
    const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE').length;
    const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED').length;

    const completionRate = totalEnrollments > 0
      ? (completedEnrollments / totalEnrollments) * 100
      : 0;

    const averageProgress = enrollments.length > 0
      ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
      : 0;

    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;

    const totalRevenue = enrollments.reduce((sum, e) =>
      sum + (e.pricePaid ? Number(e.pricePaid) : 0), 0
    );

    // Get refunds
    const refunds = await this.prisma.enrollmentRefund.aggregate({
      where: {
        enrollment: {
          courseId,
        },
        status: 'APPROVED',
      },
      _sum: {
        amount: true,
      },
    });

    const refundAmount = refunds._sum.amount ? Number(refunds._sum.amount) : 0;

    return {
      courseId,
      title: course.title,
      totalEnrollments,
      activeEnrollments,
      completedEnrollments,
      completionRate: Math.round(completionRate * 100) / 100,
      averageProgress: Math.round(averageProgress * 100) / 100,
      averageRating: averageRating ? Math.round(averageRating * 100) / 100 : null,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      refundAmount: Math.round(refundAmount * 100) / 100,
      netRevenue: Math.round((totalRevenue - refundAmount) * 100) / 100,
    };
  }

  async duplicateCourse(id: string, userId: string, orgId: string) {
    const original = await this.prisma.course.findFirst({
      where: {
        id,
        orgId,
      },
      include: {
        categories: true,
        tags: true,
        modules: {
          include: {
            lessons: true,
            assignments: true,
          },
        },
        instructors: true,
      },
    });

    if (!original) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }

    // Generate unique slug
    const existingSlugs = await this.prisma.course.findMany({
      where: { orgId },
      select: { slug: true },
    }).then(courses => courses.map(c => c.slug));

    const newSlug = generateUniqueSlug(`${original.title} (Copy)`, existingSlugs);

    // Create new course
    const newCourse = await this.prisma.course.create({
      data: {
        title: `${original.title} (Copy)`,
        description: original.description,
        thumbnail: original.thumbnail,
        level: original.level,
        duration: original.duration,
        price: original.price,
        status: CourseStatus.DRAFT,
        slug: newSlug,
        orgId,
        createdBy: userId,
        isFeatured: false,
        isPrivate: original.isPrivate,
        enrollmentLimit: original.enrollmentLimit,
        accessDuration: original.accessDuration,
        // Only copy fields that exist in your schema
      },
    });

    // Copy categories
    if (original.categories.length > 0) {
      await this.prisma.courseCategoryAssignment.createMany({
        data: original.categories.map(c => ({
          courseId: newCourse.id,
          categoryId: c.categoryId,
        })),
      });
    }

    // Copy tags
    if (original.tags.length > 0) {
      await this.prisma.courseTagAssignment.createMany({
        data: original.tags.map(t => ({
          courseId: newCourse.id,
          tagId: t.tagId,
        })),
      });
    }

    // Add creator as instructor
    await this.prisma.courseInstructor.create({
      data: {
        courseId: newCourse.id,
        userId,
        role: 'CREATOR',
      },
    });

    // Copy modules and their content
    for (const module of original.modules) {
      const newModule = await this.prisma.courseModule.create({
        data: {
          courseId: newCourse.id,
          title: module.title,
          description: module.description,
          slug: module.slug,
          order: module.order,
          type: module.type,
          date: module.date,
          isPublished: false,
          examId: module.examId,
          duration: module.duration,
          isOptional: module.isOptional,
          unlockAfterDays: module.unlockAfterDays,
        },
      });

      // Copy lessons
      for (const lesson of module.lessons) {
        await this.prisma.lesson.create({
          data: {
            moduleId: newModule.id,
            title: lesson.title,
            type: lesson.type,
            contentId: lesson.contentId,
            examId: lesson.examId,
            linkUrl: lesson.linkUrl,
            order: lesson.order,
            duration: lesson.duration,
            isOptional: lesson.isOptional,
            isPublished: false,
            description: lesson.description,
            videoUrl: lesson.videoUrl,
            videoProvider: lesson.videoProvider,
            videoDuration: lesson.videoDuration,
            allowDownload: lesson.allowDownload,
            allowPreview: lesson.allowPreview,
            completionCriteria: lesson.completionCriteria,
            minWatchPercentage: lesson.minWatchPercentage,
          },
        });
      }

      // Copy assignments
      for (const assignment of module.assignments) {
        await this.prisma.assignment.create({
          data: {
            moduleId: newModule.id,
            title: assignment.title,
            description: assignment.description,
            fileUrl: assignment.fileUrl,
            dueDate: assignment.dueDate,
            totalMarks: assignment.totalMarks,
          },
        });
      }
    }

    return this.getCourse(newCourse.id, userId, orgId);
  }

  private async isUserAdmin(userId: string, orgId: string): Promise<boolean> {
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId,
        orgId,
        role: {
          name: 'ADMIN',
        },
      },
    });

    return !!membership;
  }
}