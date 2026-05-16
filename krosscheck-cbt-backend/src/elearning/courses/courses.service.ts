import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseFilterDto,
  CourseStatus,
  AddInstructorDto,
} from './dto/course.dto';
import { slugify, generateUniqueSlug } from '../shared/utils';

// ── Helpers ────────────────────────────────────────────────────────────────

/** Safely parse a JSON field that may be stored as string or already an array */
function parseJsonArray(value: any): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value as string);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Shape a raw Prisma course row into the clean response shape */
function enrichCourse(
  course: any,
  extraStats: {
    enrollmentCount: number;
    lessonCount: number;
    reviewCount: number;
    averageRating: number | null;
  },
) {
  return {
    ...course,
    categories: (course.categories ?? []).map((c: any) => c.category ?? c),
    tags: (course.tags ?? []).map((t: any) => t.tag ?? t),
    learningObjectives: parseJsonArray(course.learningObjectives),
    requirements: parseJsonArray(course.requirements),
    currentEnrollments: extraStats.enrollmentCount,
    totalLessons: extraStats.lessonCount,
    totalReviews: extraStats.reviewCount,
    averageRating: extraStats.averageRating,
  };
}

const COURSE_INCLUDE = {
  categories: { include: { category: true } },
  tags: { include: { tag: true } },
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
      role: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} as const;

@Injectable()
export class CourseService {
  constructor(private readonly prisma: PrismaService) { }

  // Add this new method for public courses
  async getPublicCourses(filter: CourseFilterDto) {
    const where: any = {
      status: 'PUBLISHED',
      // ONLY HERE we use OR - to get BOTH types of public courses
      OR: [
        { isPublic: true },     // Org courses made public
        { orgId: null }         // System courses with no org
      ]
    };

    // Apply filters
    if (filter.level) where.level = filter.level;
    if (filter.featured !== undefined) where.isFeatured = filter.featured;
    if (filter.language) where.language = filter.language;
    if (filter.hasCertificate !== undefined) where.hasCertificate = filter.hasCertificate;

    if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
      where.price = {};
      if (filter.minPrice !== undefined) where.price.gte = filter.minPrice;
      if (filter.maxPrice !== undefined) where.price.lte = filter.maxPrice;
    }

    if (filter.categoryId) {
      where.categories = { some: { categoryId: filter.categoryId } };
    }

    if (filter.tagId) {
      where.tags = { some: { tagId: filter.tagId } };
    }

    if (filter.instructorId) {
      where.instructors = { some: { userId: filter.instructorId } };
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        { subtitle: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 10;
    const skip = (page - 1) * limit;

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        include: COURSE_INCLUDE,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where }),
    ]);

    const enrichedCourses = await Promise.all(
      courses.map((course) => this.computeStats(course)),
    );

    return {
      data: enrichedCourses,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // Add this method to get a single public course (no org check)
  async getPublicCourse(id: string, userId?: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        status: 'PUBLISHED',
        // ONLY HERE we use OR
        OR: [
          { isPublic: true },
          { orgId: null }
        ]
      },
      include: {
        ...COURSE_INCLUDE,
        modules: {
          include: {
            lessons: { orderBy: { order: 'asc' } },
            assignments: true,
          },
          orderBy: { order: 'asc' },
        },
        certificate: true,
        finalExam: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course ${id} not found or not public`);
    }

    let isEnrolled = false;
    let enrollment: any = null;
    if (userId) {
      enrollment = await this.prisma.courseEnrollment.findUnique({
        where: { courseId_userId: { courseId: id, userId } }
      });
      isEnrolled = !!enrollment;
    }

    const stats = await this.computeStats(course);

    return {
      ...stats,
      isEnrolled,
      enrollmentStatus: enrollment?.status || null
    };
  }

  async getPublicCourseBySlug(slug: string, userId?: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
        // ONLY HERE we use OR
        OR: [
          { isPublic: true },
          { orgId: null }
        ]
      },
      include: {
        ...COURSE_INCLUDE,
        modules: {
          include: {
            lessons: { orderBy: { order: 'asc' } },
            assignments: true,
          },
          orderBy: { order: 'asc' },
        },
        certificate: true,
        finalExam: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course ${slug} not found or not public`);
    }

    let isEnrolled = false;
    let enrollment: any = null;
    if (userId) {
      enrollment = await this.prisma.courseEnrollment.findUnique({
        where: { courseId_userId: { courseId: course.id, userId } }
        // where: { courseId_userId: { courseId: slug, userId } }
      });
      isEnrolled = !!enrollment;
    }

    const stats = await this.computeStats(course);

    return {
      ...stats,
      isEnrolled,
      enrollmentStatus: enrollment?.status || null
    };
  }





  // Add this method for public enrollment
  async enrollInPublicCourse(courseId: string, userId: string) {
    // Verify course is public
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        status: 'PUBLISHED',
        OR: [
          { orgId: null },
          { isPublic: true }
        ]
      }
    });

    if (!course) {
      throw new NotFoundException('Course not available for public enrollment');
    }

    // Check if already enrolled
    const existing = await this.prisma.courseEnrollment.findUnique({
      where: { courseId_userId: { courseId, userId } }
    });

    if (existing) {
      throw new BadRequestException('Already enrolled in this course');
    }

    // Create enrollment (no org check needed)
    return this.prisma.courseEnrollment.create({
      data: {
        courseId,
        userId,
        status: 'ACTIVE',
        startedAt: new Date(),
        pricePaid: course.price || 0,
        source: 'PUBLIC_MARKETPLACE'
      }
    });
  }

  // MODIFY: Make orgId optional in existing methods
  async createCourse(data: CreateCourseDto, userId: string, orgId?: string) {
    // orgId can now be undefined/null for public courses
    const existingSlugs = await this.prisma.course
      .findMany({
        where: orgId ? { orgId } : { orgId: null }, // Handle null orgId
        select: { slug: true }
      })
      .then((rows) => rows.map((r) => r.slug));

    const slug = generateUniqueSlug(data.title, existingSlugs);

    const course = await this.prisma.course.create({
      data: {
        title: data.title,
        slug,
        orgId: orgId || null, // Allow null for public courses
        createdBy: userId,
        description: data.description,
        thumbnail: data.thumbnail,
        level: data.level,
        duration: data.duration,
        price: data.price,
        isPublic: data.isPublic ?? false,
        status: data.status ?? CourseStatus.DRAFT,
        certificateId: data.certificateId,
        finalExamId: data.finalExamId,
        isFeatured: data.isFeatured ?? false,
        isPrivate: data.isPrivate ?? false,
        enrollmentLimit: data.enrollmentLimit,
        accessDuration: data.accessDuration,
        language: data.language ?? 'en',
        subtitle: data.subtitle,
        targetAudience: data.targetAudience,
        videoPreviewUrl: data.videoPreviewUrl,
        estimatedHours: data.estimatedHours,
        learningObjectives: data.learningObjectives ?? [],
        requirements: data.requirements ?? [],
        hasDiscussions: data.hasDiscussions ?? true,
        hasQA: data.hasQA ?? true,
        hasCertificate: data.hasCertificate ?? false,
        hasDownloadables: data.hasDownloadables ?? false,
      },
    });

    if (data.categoryIds?.length) {
      await this.syncCategories(course.id, data.categoryIds);
    }

    if (data.tagIds?.length) {
      await this.syncTags(course.id, data.tagIds);
    }

    return this.getCourse(course.id, userId, orgId);
  }

  // MODIFY: Make orgId optional in getCourses
  async getCourses(filter: CourseFilterDto, userId: string, orgId?: string) {
    const where: any = {};

    // Only filter by orgId if provided
    if (orgId) {
      where.orgId = orgId;
    } else {
      // When no orgId, only show public courses
      where.status = 'PUBLISHED';
      where.orgId = null;
      // where.OR = [
      //   { orgId: null },
      // ];
    }

    // Rest of your existing filter logic stays EXACTLY the same
    if (filter.status) where.status = filter.status;
    if (filter.level) where.level = filter.level;
    if (filter.featured !== undefined) where.isFeatured = filter.featured;
    if (filter.private !== undefined) where.isPrivate = filter.private;
    if (filter.language) where.language = filter.language;
    if (filter.hasCertificate !== undefined) where.hasCertificate = filter.hasCertificate;

    if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
      where.price = {};
      if (filter.minPrice !== undefined) where.price.gte = filter.minPrice;
      if (filter.maxPrice !== undefined) where.price.lte = filter.maxPrice;
    }

    if (filter.categoryId) {
      where.categories = { some: { categoryId: filter.categoryId } };
    }

    if (filter.tagId) {
      where.tags = { some: { tagId: filter.tagId } };
    }

    if (filter.instructorId) {
      where.instructors = { some: { userId: filter.instructorId } };
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        { subtitle: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 10;
    const skip = (page - 1) * limit;

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        include: COURSE_INCLUDE,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.course.count({ where }),
    ]);

    const enrichedCourses = await Promise.all(
      courses.map((course) => this.computeStats(course)),
    );

    return {
      data: enrichedCourses,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // MODIFY: Make orgId optional in getCourse
  async getCourse(id: string, userId: string, orgId?: string) {
    const where: any = { id };

    // Only add orgId filter if provided
    if (orgId) {
      where.orgId = orgId;
    } else {
      // When no orgId, only allow public courses
      where.status = 'PUBLISHED';
      where.orgId = null;
      // where.OR = [
      //   { orgId: null },
      //   { isPublicMarketplace: true }
      // ];
    }

    const course = await this.prisma.course.findFirst({
      where,
      include: {
        ...COURSE_INCLUDE,
        modules: {
          include: {
            lessons: { orderBy: { order: 'asc' } },
            assignments: true,
          },
          orderBy: { order: 'asc' },
        },
        certificate: true,
        finalExam: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course ${id} not found`);
    }

    // Private course guard - only applies if course belongs to an org
    if (course.isPrivate && course.orgId) {
      const [enrollment, instructor] = await Promise.all([
        this.prisma.courseEnrollment.findFirst({
          where: { courseId: id, userId, status: 'ACTIVE' },
        }),
        this.prisma.courseInstructor.findFirst({
          where: { courseId: id, userId },
        }),
      ]);

      if (!enrollment && !instructor) {
        throw new ForbiddenException('This is a private course');
      }
    }

    const stats = await this.computeStats(course);
    return stats;
  }


  async getCourseBySlug(slug: string, userId: string, orgId: string) {
    const where: any = { slug };

    // Only add orgId filter if provided
    if (orgId) {
      where.orgId = orgId;
    } else {
      // When no orgId, only allow public courses
      where.status = 'PUBLISHED';
      where.orgId = null;
      // where.OR = [
      //   { orgId: null },
      //   { isPublicMarketplace: true }
      // ];
    }

    const course = await this.prisma.course.findFirst({
      where,
      include: {
        ...COURSE_INCLUDE,
        modules: {
          include: {
            lessons: { orderBy: { order: 'asc' } },
            assignments: true,
          },
          orderBy: { order: 'asc' },
        },
        certificate: true,
        finalExam: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course ${slug} not found`);
    }

    // Private course guard - only applies if course belongs to an org
    if (course.isPrivate && course.orgId) {
      const [enrollment, instructor] = await Promise.all([
        this.prisma.courseEnrollment.findFirst({
          where: { courseId: slug, userId, status: 'ACTIVE' },
        }),
        this.prisma.courseInstructor.findFirst({
          where: { courseId: slug, userId },
        }),
      ]);

      if (!enrollment && !instructor) {
        throw new ForbiddenException('This is a private course');
      }
    }

    const stats = await this.computeStats(course);
    return stats;
  }

  // MODIFY: Make orgId optional in getCourseProgress
  async getCourseProgress(courseId: string, userId: string, orgId?: string) {
    const where: any = { id: courseId };
    if (orgId) where.orgId = orgId;

    const course = await this.prisma.course.findFirst({
      where,
      include: { modules: { include: { lessons: { select: { id: true } } } } },
    });

    if (!course) throw new NotFoundException(`Course ${courseId} not found`);

    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { courseId_userId: { courseId, userId } },
      include: { progressLogs: true },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    // Rest of the method stays exactly the same
    const totalLessons = await this.prisma.lesson.count({
      where: { module: { courseId } },
    });

    const completedLessons = enrollment.progressLogs.filter((l) => l.completed).length;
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
        course.modules.map(async (mod) => {
          const lessons = await this.prisma.lesson.findMany({
            where: { moduleId: mod.id },
            select: { id: true, title: true },
          });
          return {
            id: mod.id,
            title: mod.title,
            lessons: lessons.map((lesson) => ({
              id: lesson.id,
              title: lesson.title,
              completed: enrollment.progressLogs.some(
                (log) => log.lessonId === lesson.id && log.completed,
              ),
            })),
          };
        }),
      ),
    };
  }

  async updateCourse(id: string, data: UpdateCourseDto, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({ where: { id, orgId } });
    if (!course) throw new NotFoundException(`Course ${id} not found`);

    const updateData: any = { updatedBy: userId };

    if (data.title !== undefined) {
      updateData.title = data.title;
      if (data.title !== course.title) {
        const existingSlugs = await this.prisma.course
          .findMany({ where: { orgId }, select: { slug: true } })
          .then((r) => r.map((c) => c.slug));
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
    if (data.isPublic !== undefined) updateData.isPublic = data.isPublic;
    if (data.isPrivate !== undefined) updateData.isPrivate = data.isPrivate;
    if (data.enrollmentLimit !== undefined) updateData.enrollmentLimit = data.enrollmentLimit;
    if (data.accessDuration !== undefined) updateData.accessDuration = data.accessDuration;
    if (data.language !== undefined) updateData.language = data.language;
    if (data.subtitle !== undefined) updateData.subtitle = data.subtitle;
    if (data.targetAudience !== undefined) updateData.targetAudience = data.targetAudience;
    if (data.videoPreviewUrl !== undefined) updateData.videoPreviewUrl = data.videoPreviewUrl;
    if (data.estimatedHours !== undefined) updateData.estimatedHours = data.estimatedHours;
    if (data.learningObjectives !== undefined) updateData.learningObjectives = data.learningObjectives;
    if (data.requirements !== undefined) updateData.requirements = data.requirements;
    if (data.hasDiscussions !== undefined) updateData.hasDiscussions = data.hasDiscussions;
    if (data.hasQA !== undefined) updateData.hasQA = data.hasQA;
    if (data.hasCertificate !== undefined) updateData.hasCertificate = data.hasCertificate;
    if (data.hasDownloadables !== undefined) updateData.hasDownloadables = data.hasDownloadables;

    await this.prisma.course.update({ where: { id }, data: updateData });

    if (data.categoryIds) await this.syncCategories(id, data.categoryIds);
    if (data.tagIds) await this.syncTags(id, data.tagIds);

    return this.getCourse(id, userId, orgId);
  }

  async deleteCourse(id: string, orgId: string) {
    const course = await this.prisma.course.findFirst({ where: { id, orgId } });
    if (!course) throw new NotFoundException(`Course ${id} not found`);

    const enrollmentCount = await this.prisma.courseEnrollment.count({
      where: { courseId: id },
    });
    if (enrollmentCount > 0) {
      throw new BadRequestException('Cannot delete a course that has active enrollments');
    }

    await this.prisma.course.delete({ where: { id } });
    return { message: 'Course deleted successfully' };
  }

  async publishCourse(id: string, orgId: string) {
    const course = await this.prisma.course.findFirst({ where: { id, orgId } });
    if (!course) throw new NotFoundException(`Course ${id} not found`);
    if (course.status === CourseStatus.PUBLISHED) {
      throw new BadRequestException('Course is already published');
    }

    return this.prisma.course.update({
      where: { id },
      data: { status: CourseStatus.PUBLISHED, publishedAt: new Date() },
    });
  }

  async addInstructor(courseId: string, data: AddInstructorDto, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) throw new NotFoundException(`Course ${courseId} not found`);

    const existing = await this.prisma.courseInstructor.findFirst({
      where: { courseId, userId: data.userId },
    });
    if (existing) {
      throw new BadRequestException('User is already an instructor on this course');
    }

    const membership = await this.prisma.membership.findFirst({
      where: { userId: data.userId, orgId, status: 'ACTIVE' },
    });
    if (!membership) {
      throw new BadRequestException('User is not a member of this organisation');
    }

    const role = await this.prisma.role.findFirst({
      where: {
        id: data.roleId,
        OR: [{ orgId: null }, { orgId }],
      },
    });
    if (!role) {
      throw new BadRequestException('Invalid role');
    }

    return this.prisma.courseInstructor.create({
      data: {
        courseId,
        userId: data.userId,
        roleId: data.roleId,
        assignedAt: new Date(),
      },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, avatar: true },
        },
        role: { select: { id: true, name: true } },
      },
    });
  }

  async removeInstructor(courseId: string, instructorId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) throw new NotFoundException(`Course ${courseId} not found`);

    const record = await this.prisma.courseInstructor.findFirst({
      where: { courseId, userId: instructorId },
    });
    if (!record) throw new NotFoundException('Instructor not found on this course');

    await this.prisma.courseInstructor.delete({ where: { id: record.id } });
    return { message: 'Instructor removed successfully' };
  }

  async getCourseInstructors(courseId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) throw new NotFoundException(`Course ${courseId} not found`);

    return this.prisma.courseInstructor.findMany({
      where: { courseId },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, avatar: true },
        },
        role: { select: { id: true, name: true } },
      },
      orderBy: { assignedAt: 'asc' },
    });
  }


  async getCourseStatistics(courseId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, orgId },
    });
    if (!course) throw new NotFoundException(`Course ${courseId} not found`);

    const [enrollments, reviews, refunds] = await Promise.all([
      this.prisma.courseEnrollment.findMany({ where: { courseId } }),
      this.prisma.courseReview.findMany({ where: { courseId } }),
      this.prisma.enrollmentRefund.aggregate({
        where: { enrollment: { courseId }, status: 'APPROVED' },
        _sum: { amount: true },
      }),
    ]);

    const totalEnrollments = enrollments.length;
    const activeEnrollments = enrollments.filter((e) => e.status === 'ACTIVE').length;
    const completedEnrollments = enrollments.filter((e) => e.status === 'COMPLETED').length;
    const completionRate = totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0;
    const averageProgress = enrollments.length > 0
      ? enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length
      : 0;
    const averageRating = reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;
    const totalRevenue = enrollments.reduce((s, e) => s + Number(e.pricePaid ?? 0), 0);
    const refundAmount = Number(refunds._sum.amount ?? 0);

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
      where: { id, orgId },
      include: {
        categories: true,
        tags: true,
        modules: { include: { lessons: true, assignments: true } },
      },
    });
    if (!original) throw new NotFoundException(`Course ${id} not found`);

    const existingSlugs = await this.prisma.course
      .findMany({ where: { orgId }, select: { slug: true } })
      .then((r) => r.map((c) => c.slug));

    const newSlug = generateUniqueSlug(`${original.title} (Copy)`, existingSlugs);

    const newCourse = await this.prisma.course.create({
      data: {
        title: `${original.title} (Copy)`,
        slug: newSlug,
        orgId,
        createdBy: userId,
        description: original.description,
        thumbnail: original.thumbnail,
        level: original.level,
        duration: original.duration,
        price: original.price,
        status: CourseStatus.DRAFT,
        isFeatured: false,
        isPrivate: original.isPrivate,
        enrollmentLimit: original.enrollmentLimit,
        accessDuration: original.accessDuration,
        language: original.language,
        subtitle: original.subtitle,
        targetAudience: original.targetAudience,
        videoPreviewUrl: original.videoPreviewUrl,
        estimatedHours: original.estimatedHours,
        learningObjectives: original.learningObjectives ?? [],
        requirements: original.requirements ?? [],
        hasDiscussions: original.hasDiscussions,
        hasQA: original.hasQA,
        hasCertificate: original.hasCertificate,
        hasDownloadables: original.hasDownloadables,
      },
    });

    if (original.categories.length) {
      await this.prisma.courseCategoryAssignment.createMany({
        data: original.categories.map((c) => ({
          courseId: newCourse.id,
          categoryId: c.categoryId,
        })),
      });
    }

    if (original.tags.length) {
      await this.prisma.courseTagAssignment.createMany({
        data: original.tags.map((t) => ({
          courseId: newCourse.id,
          tagId: t.tagId,
        })),
      });
    }

    const originalInstructors = await this.prisma.courseInstructor.findMany({
      where: { courseId: id },
    });

    for (const instructor of originalInstructors) {
      await this.prisma.courseInstructor.create({
        data: {
          courseId: newCourse.id,
          userId: instructor.userId,
          roleId: instructor.roleId,
          assignedAt: new Date(),
        },
      });
    }

    for (const mod of original.modules) {
      const newMod = await this.prisma.courseModule.create({
        data: {
          courseId: newCourse.id,
          title: mod.title,
          description: mod.description,
          slug: mod.slug,
          order: mod.order,
          type: mod.type,
          date: mod.date,
          isPublished: false,
          examId: mod.examId,
          duration: mod.duration,
          isOptional: mod.isOptional,
          unlockAfterDays: mod.unlockAfterDays,
        },
      });

      for (const lesson of mod.lessons) {
        await this.prisma.lesson.create({
          data: {
            moduleId: newMod.id,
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

      for (const assignment of mod.assignments) {
        await this.prisma.assignment.create({
          data: {
            moduleId: newMod.id,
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

  private async computeStats(course: any) {
    const [enrollmentCount, lessonCount, reviewCount, reviews] = await Promise.all([
      this.prisma.courseEnrollment.count({ where: { courseId: course.id } }),
      this.prisma.lesson.count({ where: { module: { courseId: course.id } } }),
      this.prisma.courseReview.count({ where: { courseId: course.id } }),
      this.prisma.courseReview.findMany({
        where: { courseId: course.id },
        select: { rating: true },
      }),
    ]);

    const averageRating = reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;

    return enrichCourse(course, { enrollmentCount, lessonCount, reviewCount, averageRating });
  }

  private async syncCategories(courseId: string, categoryIds: string[]) {
    await this.prisma.courseCategoryAssignment.deleteMany({ where: { courseId } });
    if (categoryIds.length) {
      await this.prisma.courseCategoryAssignment.createMany({
        data: categoryIds.map((categoryId) => ({ courseId, categoryId })),
      });
    }
  }

  private async syncTags(courseId: string, tagIds: string[]) {
    await this.prisma.courseTagAssignment.deleteMany({ where: { courseId } });
    if (tagIds.length) {
      await this.prisma.courseTagAssignment.createMany({
        data: tagIds.map((tagId) => ({ courseId, tagId })),
      });
    }
  }
}