// ============================================
// LESSON SERVICE - Complete with Attachments
// src/elearning/lessons/lessons.service.ts
// ============================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateLessonDto,
  UpdateLessonDto,
  TrackLessonProgressDto,
  LessonFilterDto,
  LessonType,
  CompletionCriteria,
  BulkLessonUpdateDto,
  LessonProgressData,
} from './dto/lesson.dto';


@Injectable()
export class LessonService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Create a new lesson
   */
  async createLesson(data: CreateLessonDto, userId: string, orgId: string) {
    // Validate module exists and belongs to org
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id: data.moduleId,
        course: {
          orgId,
        },
      },
      include: {
        course: true,
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found or does not belong to your organization');
    }

    // Validate type-specific requirements
    await this.validateLessonData(data, orgId);

    // Get the next order number
    const lastLesson = await this.prisma.lesson.findFirst({
      where: { moduleId: data.moduleId },
      orderBy: { order: 'desc' },
    });

    const order = lastLesson ? lastLesson.order + 1 : 1;

    // Create lesson
    const lesson = await this.prisma.lesson.create({
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        contentId: data.contentId,
        examId: data.examId,
        linkUrl: data.linkUrl,
        videoUrl: data.videoUrl,
        videoProvider: data.videoProvider,
        duration: data.duration,
        videoDuration: data.videoDuration,
        moduleId: data.moduleId,
        order,
        isOptional: data.isOptional ?? false,
        allowDownload: data.allowDownload ?? false,
        allowPreview: data.allowPreview ?? false,
        completionCriteria: data.completionCriteria,
        minWatchPercentage: data.minWatchPercentage ?? 80,
        requiredTime: data.requiredTime,
        passingScore: data.passingScore,
        isPublished: false,
      },
    });

    // Add attachments if provided
    if (data.attachments && data.attachments.length > 0) {
      await this.addAttachments(lesson.id, data.attachments, orgId);
    }

    // Update course metadata
    await this.updateCourseLessonCount(module.courseId);

    return this.getLesson(lesson.id, userId, orgId);
  }

  /**
   * Get lessons with filters
   */
  async getLessons(filter: LessonFilterDto, userId: string, orgId: string) {
    const where: any = {
      module: {
        course: {
          orgId,
        },
      },
    };

    if (filter.moduleId) {
      where.moduleId = filter.moduleId;
    }

    if (filter.courseId) {
      where.module = {
        ...where.module,
        courseId: filter.courseId,
      };
    }

    if (filter.published !== undefined) {
      where.isPublished = filter.published;
    }

    if (filter.optional !== undefined) {
      where.isOptional = filter.optional;
    }

    if (filter.type) {
      where.type = filter.type;
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const lessons = await this.prisma.lesson.findMany({
      where,
      include: {
        content: true,
        exam: {
          select: {
            id: true,
            title: true,
            duration: true,
            passingScore: true,
          },
        },
        attachments: true,
        module: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                orgId: true,
              },
            },
          },
        },
        _count: {
          select: {
            progress: true,
            views: true,
          },
        },
      },
      orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
    });

    // Enrich with user progress if user is authenticated
    const enrichedLessons = await Promise.all(
      lessons.map(async (lesson) => {
        let progress: LessonProgressData | null = null;

        if (userId) {
          const enrollment = await this.prisma.courseEnrollment.findFirst({
            where: {
              userId,
              courseId: lesson.module.courseId,
              status: 'ACTIVE',
            },
          });

          if (enrollment) {
            progress = await this.getLessonProgress(lesson.id, enrollment.id, userId);
          }
        }

        return {
          ...lesson,
          progress,
        };
      })
    );

    return enrichedLessons;
  }

  /**
   * Get single lesson by ID
   */
  async getLesson(id: string, userId: string, orgId: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
      include: {
        content: true,
        exam: {
          select: {
            id: true,
            title: true,
            description: true,
            duration: true,
            passingScore: true,
            maxAttempts: true,
          },
        },
        attachments: true,
        module: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                orgId: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Get user progress if enrolled
    let progress: LessonProgressData | null = null;
    if (userId) {
      const enrollment = await this.prisma.courseEnrollment.findFirst({
        where: {
          userId,
          courseId: lesson.module.courseId,
          status: 'ACTIVE',
        },
      });

      if (enrollment) {
        progress = await this.getLessonProgress(id, enrollment.id, userId);
      }
    }

    return {
      ...lesson,
      progress,
    };
  }

  /**
   * Update lesson
   */
  async updateLesson(id: string, data: UpdateLessonDto, userId: string, orgId: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
      include: {
        module: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Validate type-specific data if type is changing
    if (data.type && data.type !== lesson.type) {
      await this.validateLessonData(data as any, orgId);
    }

    const updated = await this.prisma.lesson.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        contentId: data.contentId,
        examId: data.examId,
        videoUrl: data.videoUrl,
        videoProvider: data.videoProvider,
        duration: data.duration,
        videoDuration: data.videoDuration,
        isOptional: data.isOptional,
        allowDownload: data.allowDownload,
        allowPreview: data.allowPreview,
        isPublished: data.isPublished,
        completionCriteria: data.completionCriteria,
        minWatchPercentage: data.minWatchPercentage,
        requiredTime: data.requiredTime,
        passingScore: data.passingScore,
      },
      include: {
        content: true,
        exam: true,
        attachments: true,
        module: {
          include: {
            course: true,
          },
        },
      },
    });

    // Update course metadata
    await this.updateCourseMetadata(lesson.module.courseId);

    return updated;
  }

  /**
   * Delete lesson
   */
  async deleteLesson(id: string, orgId: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
      include: {
        module: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Check if lesson has completions
    const hasProgress = await this.prisma.lessonProgress.count({
      where: { lessonId: id, completed: true },
    });

    if (hasProgress > 0) {
      throw new BadRequestException(
        'Cannot delete lesson with student progress. Archive the course instead.'
      );
    }

    // Reorder remaining lessons
    await this.reorderLessonsAfterDeletion(lesson.moduleId, lesson.order);

    // Delete lesson
    await this.prisma.lesson.delete({
      where: { id },
    });

    // Update course counts
    await this.updateCourseLessonCount(lesson.module.courseId);

    return { message: 'Lesson deleted successfully' };
  }

  /**
   * Update lesson order within a module
   */
  async updateLessonOrder(moduleId: string, lessonIds: string[], orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    // Verify all lessons belong to this module
    const lessons = await this.prisma.lesson.findMany({
      where: {
        id: { in: lessonIds },
        moduleId,
      },
    });

    if (lessons.length !== lessonIds.length) {
      throw new BadRequestException('Some lessons do not belong to this module');
    }

    // Update orders in transaction
    await this.prisma.$transaction(
      lessonIds.map((id, index) =>
        this.prisma.lesson.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    );

    return { message: 'Lesson order updated successfully' };
  }

  /**
   * Track lesson progress
   */
  async trackProgress(lessonId: string, userId: string, data: TrackLessonProgressDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    // Check enrollment
    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        courseId: lesson.module.courseId,
        status: 'ACTIVE',
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    // Update or create lesson view
    const lessonView = await this.prisma.lessonView.upsert({
      where: {
        userId_lessonId: {
          userId,
          lessonId,
        },
      },
      update: {
        viewCount: { increment: 1 },
        totalDuration: lesson.videoDuration || 0,
        completedDuration: data.currentTime || 0,
        lastPosition: data.currentTime,
        lastViewedAt: new Date(),
      },
      create: {
        userId,
        lessonId,
        enrollmentId: enrollment.id,
        viewCount: 1,
        totalDuration: lesson.videoDuration || 0,
        completedDuration: data.currentTime || 0,
        lastPosition: data.currentTime,
      },
    });

    // Determine completion status
    const completed = await this.checkLessonCompletion(lesson, lessonView, data, userId);

    // Update lesson progress if completed
    if (completed) {
      await this.prisma.lessonProgress.upsert({
        where: {
          lessonId_enrollmentId: {
            lessonId,
            enrollmentId: enrollment.id,
          },
        },
        update: {
          completed: true,
          completedAt: new Date(),
        },
        create: {
          lessonId,
          enrollmentId: enrollment.id,
          completed: true,
          completedAt: new Date(),
        },
      });

      // Update course enrollment progress
      await this.updateCourseProgress(enrollment.id);
    }

    return {
      lessonId,
      completed,
      completedAt: completed ? new Date() : null,
      currentTime: data.currentTime,
      percentage: data.percentage,
      viewCount: lessonView.viewCount,
      totalDuration: lessonView.totalDuration,
      completedDuration: lessonView.completedDuration,
    };
  }

  /**
   * Get lesson progress
   */
  async getProgress(lessonId: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        courseId: lesson.module.courseId,
      },
    });

    if (!enrollment) {
      return {
        lessonId,
        completed: false,
        completedAt: null,
        currentTime: null,
        percentage: 0,
        viewCount: 0,
        totalDuration: 0,
        completedDuration: 0,
      };
    }

    return await this.getLessonProgress(lessonId, enrollment.id, userId);
  }

  /**
   * Manually mark lesson as complete
   */
  async markComplete(lessonId: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        courseId: lesson.module.courseId,
        status: 'ACTIVE',
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    await this.prisma.lessonProgress.upsert({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId: enrollment.id,
        },
      },
      update: {
        completed: true,
        completedAt: new Date(),
      },
      create: {
        lessonId,
        enrollmentId: enrollment.id,
        completed: true,
        completedAt: new Date(),
      },
    });

    // Update course progress
    await this.updateCourseProgress(enrollment.id);

    return { message: 'Lesson marked as complete' };
  }

  /**
   * Unmark lesson completion
   */
  async unmarkComplete(lessonId: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        courseId: lesson.module.courseId,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    await this.prisma.lessonProgress.deleteMany({
      where: {
        lessonId,
        enrollmentId: enrollment.id,
      },
    });

    // Update course progress
    await this.updateCourseProgress(enrollment.id);

    return { message: 'Lesson completion removed' };
  }

  /**
   * Bulk update lessons
   */
  async bulkUpdate(data: BulkLessonUpdateDto, orgId: string) {
    const updates = data.lessons.map((lesson) =>
      this.prisma.lesson.updateMany({
        where: {
          id: lesson.id,
          module: {
            course: {
              orgId,
            },
          },
        },
        data: {
          ...(lesson.title && { title: lesson.title }),
          ...(lesson.description !== undefined && { description: lesson.description }),
          ...(data.publishAll !== undefined
            ? { isPublished: data.publishAll }
            : lesson.isPublished !== undefined && { isPublished: lesson.isPublished }),
        },
      })
    );

    await Promise.all(updates);

    return { message: 'Lessons updated successfully' };
  }

  /**
   * Add attachments to lesson
   */
  async addAttachments(lessonId: string, fileUrls: string[], orgId: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        module: {
          course: {
            orgId,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const attachments = await Promise.all(
      fileUrls.map((url) =>
        this.prisma.attachment.create({
          data: {
            name: url.split('/').pop() || 'attachment',
            url,
            type: this.getFileType(url),
            size: 0,
            lessonId,
          },
        })
      )
    );

    return attachments;
  }

  /**
   * Delete attachment
   */
  async deleteAttachment(lessonId: string, attachmentId: string, orgId: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        module: {
          course: {
            orgId,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const attachment = await this.prisma.attachment.findFirst({
      where: {
        id: attachmentId,
        lessonId,
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    await this.prisma.attachment.delete({
      where: { id: attachmentId },
    });

    return { message: 'Attachment deleted successfully' };
  }

  /**
   * Get module lessons
   */
  async getModuleLessons(moduleId: string, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    return this.getLessons({ moduleId }, userId, orgId);
  }

  /**
   * Get course lesson statistics
   */
  async getCourseLessonStats(courseId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const lessons = await this.prisma.lesson.findMany({
      where: {
        module: {
          courseId,
        },
      },
      include: {
        _count: {
          select: {
            progress: {
              where: { completed: true },
            },
            views: true,
          },
        },
      },
    });

    const totalLessons = lessons.length;
    const totalVideoLessons = lessons.filter((l) => l.type === LessonType.VIDEO).length;
    const totalQuizLessons = lessons.filter((l) => l.type === LessonType.QUIZ).length;
    const totalTextLessons = lessons.filter((l) => l.type === LessonType.TEXT).length;

    const totalViews = lessons.reduce((acc, lesson) => acc + (lesson._count?.views || 0), 0);
    const totalCompletions = lessons.reduce(
      (acc, lesson) => acc + (lesson._count?.progress || 0),
      0
    );

    const totalPossibleCompletions = totalLessons * (course.currentEnrollments || 1);
    const averageCompletionRate =
      totalPossibleCompletions > 0 ? (totalCompletions / totalPossibleCompletions) * 100 : 0;

    return {
      totalLessons,
      totalVideoLessons,
      totalQuizLessons,
      totalTextLessons,
      totalViews,
      totalCompletions,
      averageCompletionRate: Math.round(averageCompletionRate * 100) / 100,
      lessons: lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        type: lesson.type,
        viewCount: lesson._count?.views || 0,
        completionCount: lesson._count?.progress || 0,
        completionRate:
          course.currentEnrollments > 0
            ? Math.round(
              ((lesson._count?.progress || 0) / course.currentEnrollments) * 100 * 100
            ) / 100
            : 0,
      })),
    };
  }

  // Add to LessonService class

  /**
   * Get public lessons for a module (for non-enrolled users or preview)
   */
  /**
 * Get public lessons for a module (for non-enrolled users or preview)
 */
  async getPublicModuleLessons(moduleId: string, userId?: string) {
    // Verify module belongs to a public course
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        isPublished: true,
        course: {
          status: 'PUBLISHED',
          OR: [
            { isPublic: true },
            { orgId: null }
          ]
        }
      },
      include: {
        course: true
      }
    });

    if (!module) {
      throw new NotFoundException('Module not found or not public');
    }

    // Check if user is enrolled
    let isEnrolled = false;
    let enrollment: any = null;  // ← FIXED: Changed from 'let enrollment = null;'

    if (userId) {
      enrollment = await this.prisma.courseEnrollment.findFirst({
        where: {
          userId,
          courseId: module.courseId,
          status: 'ACTIVE'
        }
      });
      isEnrolled = !!enrollment;
    }

    // Get lessons
    const lessons = await this.prisma.lesson.findMany({
      where: {
        moduleId,
        isPublished: true,
      },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        title: true,
        type: true,
        duration: true,
        order: true,
        description: true,
        allowPreview: true,
      }
    });

    // Get completed lessons if enrolled
    let completedLessonIds: Set<string> = new Set();
    if (isEnrolled && enrollment) {
      const completed = await this.prisma.lessonProgress.findMany({
        where: {
          enrollmentId: enrollment.id,  // ← Now enrollment.id exists
          completed: true,
          lesson: {
            moduleId,
          }
        },
        select: { lessonId: true }
      });
      completedLessonIds = new Set(completed.map(c => c.lessonId));
    }

    return lessons.map(lesson => ({
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      duration: lesson.duration,
      order: lesson.order,
      description: lesson.description,
      isLocked: !isEnrolled && !lesson.allowPreview,
      allowPreview: lesson.allowPreview,
      completed: completedLessonIds.has(lesson.id),
    }));
  }
  /**
   * Get public lesson details (for preview)
   */
  async getPublicLesson(lessonId: string, userId?: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        isPublished: true,
        module: {
          isPublished: true,
          course: {
            status: 'PUBLISHED',
            OR: [
              { isPublic: true },
              { orgId: null }
            ]
          }
        }
      },
      include: {
        module: {
          include: {
            course: true
          }
        },
        content: true,
        attachments: true
      }
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found or not public');
    }

    // Check enrollment
    let isEnrolled = false;
    let enrollment: any = null;  // ← FIXED: Use 'any' type

    if (userId) {
      enrollment = await this.prisma.courseEnrollment.findFirst({
        where: {
          userId,
          courseId: lesson.module.courseId,
          status: 'ACTIVE'
        }
      });
      isEnrolled = !!enrollment;
    }

    const canAccess = isEnrolled || lesson.allowPreview;

    if (!canAccess) {
      return {
        id: lesson.id,
        title: lesson.title,
        type: lesson.type,
        duration: lesson.duration,
        isLocked: true,
        message: 'Enroll in this course to access this lesson'
      };
    }

    return {
      ...lesson,
      canAccess: true,
      isLocked: false
    };
  }
  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  private async validateLessonData(data: Partial<CreateLessonDto>, orgId: string) {
    // Validate content if provided
    if (data.contentId) {
      const content = await this.prisma.content.findFirst({
        where: {
          id: data.contentId,
          orgId,
        },
      });

      if (!content) {
        throw new NotFoundException('Content not found');
      }
    }

    // Validate exam if provided
    if (data.examId) {
      const exam = await this.prisma.exam.findFirst({
        where: {
          id: data.examId,
          orgId,
        },
      });

      if (!exam) {
        throw new NotFoundException('Exam not found');
      }
    }

    // Type-specific validation
    if (data.type === LessonType.VIDEO && !data.videoUrl) {
      throw new BadRequestException('Video URL is required for VIDEO type lessons');
    }

    if (data.type === LessonType.LINK && !data.linkUrl) {
      throw new BadRequestException('Link URL is required for LINK type lessons');
    }

    if (data.type === LessonType.TEXT && !data.contentId) {
      throw new BadRequestException('Content ID is required for TEXT type lessons');
    }
  }

  private async getLessonProgress(
    lessonId: string,
    enrollmentId: string,
    userId: string
  ): Promise<LessonProgressData> {
    const lessonProgress = await this.prisma.lessonProgress.findUnique({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId,
        },
      },
    });

    const lessonView = await this.prisma.lessonView.findUnique({
      where: {
        userId_lessonId: {
          userId,
          lessonId,
        },
      },
    });

    return {
      completed: lessonProgress?.completed || false,
      completedAt: lessonProgress?.completedAt,
      currentTime: lessonView?.lastPosition,
      percentage:
        lessonView?.completedDuration && lessonView?.totalDuration
          ? Math.min(
            100,
            Math.round((lessonView.completedDuration / lessonView.totalDuration) * 100)
          )
          : 0,
      viewCount: lessonView?.viewCount || 0,
      totalDuration: lessonView?.totalDuration || 0,
      completedDuration: lessonView?.completedDuration || 0,
    };
  }

  private async checkLessonCompletion(
    lesson: any,
    lessonView: any,
    data: TrackLessonProgressDto,
    userId: string
  ): Promise<boolean> {
    // Manual completion
    if (data.completed) {
      return true;
    }

    // Check based on completion criteria
    switch (lesson.completionCriteria) {
      case CompletionCriteria.TIME_SPENT:
        if (lesson.requiredTime) {
          return (lessonView.completedDuration || 0) >= lesson.requiredTime;
        }
        break;

      case CompletionCriteria.VIDEO_COMPLETE:
        if (lesson.videoDuration) {
          const minDuration = lesson.minWatchPercentage
            ? (lesson.minWatchPercentage / 100) * lesson.videoDuration
            : 0.8 * lesson.videoDuration;
          return (lessonView.completedDuration || 0) >= minDuration;
        }
        break;

      case CompletionCriteria.QUIZ_PASS:
      case CompletionCriteria.EXAM_PASS:
        // This would need to be checked separately when quiz/exam is completed
        return false;

      default:
        return false;
    }

    return false;
  }

  private async updateCourseProgress(enrollmentId: string) {
    const enrollment = await this.prisma.courseEnrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        course: {
          include: {
            modules: {
              include: {
                lessons: {
                  where: {
                    isOptional: false,
                  },
                },
              },
            },
          },
        },
        progressLogs: {
          where: {
            completed: true,
          },
        },
      },
    });

    if (!enrollment) return;

    const requiredLessons = enrollment.course.modules.flatMap((m) => m.lessons);
    const totalLessons = requiredLessons.length;

    if (totalLessons === 0) return;

    const completedLessons = enrollment.progressLogs.filter((p) =>
      requiredLessons.some((l) => l.id === p.lessonId)
    ).length;

    const progress = (completedLessons / totalLessons) * 100;
    const isCompleted = progress === 100;

    await this.prisma.courseEnrollment.update({
      where: { id: enrollmentId },
      data: {
        progress,
        certificateEligible: progress >= 80,
        completedAt: isCompleted && !enrollment.completedAt ? new Date() : enrollment.completedAt,
        status: isCompleted ? 'COMPLETED' : 'ACTIVE',
        lastAccessedAt: new Date(),
      },
    });
  }

  private async updateCourseLessonCount(courseId: string) {
    const lessonCount = await this.prisma.lesson.count({
      where: {
        module: {
          courseId,
        },
      },
    });

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        totalLessons: lessonCount,
      },
    });
  }

  private async updateCourseMetadata(courseId: string) {
    const lessons = await this.prisma.lesson.findMany({
      where: {
        module: {
          courseId,
        },
      },
    });

    const totalDuration = lessons.reduce((sum, lesson) => sum + (lesson.duration || 0), 0);

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        totalLessons: lessons.length,
        totalDuration,
        lastUpdatedContent: new Date(),
      },
    });
  }

  private async reorderLessonsAfterDeletion(moduleId: string, deletedOrder: number) {
    const remainingLessons = await this.prisma.lesson.findMany({
      where: {
        moduleId,
        order: { gt: deletedOrder },
      },
      orderBy: { order: 'asc' },
    });

    await this.prisma.$transaction(
      remainingLessons.map((lesson) =>
        this.prisma.lesson.update({
          where: { id: lesson.id },
          data: { order: lesson.order - 1 },
        })
      )
    );
  }

  private getFileType(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase() || '';

    const typeMap: Record<string, string> = {
      jpg: 'image',
      jpeg: 'image',
      png: 'image',
      gif: 'image',
      mp4: 'video',
      avi: 'video',
      mov: 'video',
      mp3: 'audio',
      wav: 'audio',
      pdf: 'pdf',
      doc: 'document',
      docx: 'document',
      xls: 'spreadsheet',
      xlsx: 'spreadsheet',
      ppt: 'presentation',
      pptx: 'presentation',
      zip: 'archive',
      rar: 'archive',
    };

    return typeMap[extension] || 'other';
  }
}