import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateModuleDto,
  UpdateModuleDto,
  ModuleFilterDto,
  ModuleType,
  BulkModuleUpdateDto,
} from './dto/module.dto';
import { slugify } from '../shared/utils';

@Injectable()
export class ModuleService {
  constructor(private prisma: PrismaService) { }

  async createModule(data: CreateModuleDto, userId: string, orgId: string) {
    // Validate course exists and belongs to org
    const course = await this.prisma.course.findFirst({
      where: {
        id: data.courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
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

    // Get the next order number
    const lastModule = await this.prisma.courseModule.findFirst({
      where: { courseId: data.courseId },
      orderBy: { order: 'desc' },
    });

    const order = lastModule ? lastModule.order + 1 : 1;
    const slug = slugify(data.title);

    const module = await this.prisma.courseModule.create({
      data: {
        title: data.title,
        description: data.description,
        slug,
        courseId: data.courseId,
        type: data.type,
        date: data.date ? new Date(data.date) : null,
        duration: data.duration,
        order,
        isOptional: data.isOptional || false,
        unlockAfterDays: data.unlockAfterDays,
        examId: data.examId,
      },
      include: {
        course: true,
        exam: true,
      },
    });

    // Handle prerequisites if provided
    if (data.prerequisites && data.prerequisites.length > 0) {
      // Validate prerequisites belong to same course
      const prerequisites = await this.prisma.courseModule.findMany({
        where: {
          id: { in: data.prerequisites },
          courseId: data.courseId,
        },
      });

      if (prerequisites.length !== data.prerequisites.length) {
        throw new BadRequestException('Some prerequisites not found or belong to different course');
      }

      // You might want to create a separate model for module prerequisites
      // For now, we'll skip this implementation
    }

    return this.enrichModuleWithStats(module, userId);
  }

  async getModules(filter: ModuleFilterDto, userId: string, orgId: string) {
    const where: any = {
      course: {
        orgId,
      },
    };

    if (filter.courseId) {
      where.courseId = filter.courseId;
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

    const modules = await this.prisma.courseModule.findMany({
      where,
      include: {
        course: true,
        exam: true,
        _count: {
          select: {
            lessons: true,
            assignments: true,
            quizzes: true,
          },
        },
      },
      orderBy: [
        { order: 'asc' },
      ],
    });

    // Enrich with user progress if user is enrolled
    const enrichedModules = await Promise.all(
      modules.map(module => this.enrichModuleWithStats(module, userId))
    );

    return enrichedModules;
  }

  async getModule(id: string, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
      include: {
        course: true,
        exam: true,
        lessons: {
          include: {
            content: true,
            quizzes: true,
            attachments: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
        assignments: {
          include: {
            submissions: {
              where: { userId },
            },
          },
        },
        quizzes: {
          include: {
            attempts: {
              where: { userId },
            },
          },
        },
        _count: {
          select: {
            lessons: true,
            assignments: true,
            quizzes: true,
          },
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    return this.enrichModuleWithStats(module, userId);
  }

  async updateModule(id: string, data: UpdateModuleDto, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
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

    const updatedModule = await this.prisma.courseModule.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        date: data.date ? new Date(data.date) : null,
        duration: data.duration,
        isOptional: data.isOptional,
        isPublished: data.isPublished,
        unlockAfterDays: data.unlockAfterDays,
        examId: data.examId,
      },
      include: {
        course: true,
        exam: true,
      },
    });

    return this.enrichModuleWithStats(updatedModule, userId);
  }

  async deleteModule(id: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    // Reorder remaining modules
    const remainingModules = await this.prisma.courseModule.findMany({
      where: {
        courseId: module.courseId,
        id: { not: id },
        order: { gt: module.order },
      },
      orderBy: { order: 'asc' },
    });

    // Update orders
    for (const remainingModule of remainingModules) {
      await this.prisma.courseModule.update({
        where: { id: remainingModule.id },
        data: { order: remainingModule.order - 1 },
      });
    }

    await this.prisma.courseModule.delete({
      where: { id },
    });

    return { message: 'Module deleted successfully' };
  }

  async updateModuleOrder(courseId: string, moduleIds: string[], orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Verify all modules belong to this course
    const modules = await this.prisma.courseModule.findMany({
      where: {
        id: { in: moduleIds },
        courseId,
      },
    });

    if (modules.length !== moduleIds.length) {
      throw new BadRequestException('Some modules do not belong to this course');
    }

    // Update orders
    const updates = moduleIds.map((id, index) =>
      this.prisma.courseModule.update({
        where: { id },
        data: { order: index + 1 },
      })
    );

    await Promise.all(updates);

    return { message: 'Module order updated successfully' };
  }

  async bulkUpdate(data: BulkModuleUpdateDto, orgId: string) {
    const updates = data.modules.map(module =>
      this.prisma.courseModule.updateMany({
        where: {
          id: module.id,
          course: {
            orgId,
          },
        },
        data: {
          ...(module.title && { title: module.title }),
          ...(module.description && { description: module.description }),
          ...(module.isPublished !== undefined && { isPublished: data.publishAll || module.isPublished }),
        },
      })
    );

    await Promise.all(updates);

    return { message: 'Modules updated successfully' };
  }

  async getCourseModules(courseId: string, userId: string, orgId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        orgId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.getModules({ courseId }, userId, orgId);
  }

  async getModuleStatistics(id: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
      include: {
        course: true,
        lessons: {
          include: {
            progress: {
              include: {
                enrollment: true,
              },
            },
            views: true,
          },
        },
        assignments: {
          include: {
            submissions: true,
          },
        },
        quizzes: {
          include: {
            attempts: true,
          },
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    const totalStudents = module.course.currentEnrollments || 0;

    // Calculate completion stats from lessons
    const completedStudents = new Set();
    let totalTimeSpent = 0;
    let totalViews = 0;

    module.lessons.forEach(lesson => {
      lesson.progress.forEach(progress => {
        if (progress.completed) {
          completedStudents.add(progress.enrollment.userId);
        }
      });

      lesson.views.forEach(view => {
        totalTimeSpent += view.totalDuration || 0;
        totalViews += view.viewCount || 0;
      });
    });

    const completionRate = totalStudents > 0
      ? (completedStudents.size / totalStudents) * 100
      : 0;

    const averageTimeSpent = completedStudents.size > 0
      ? totalTimeSpent / completedStudents.size / 60 // Convert to minutes
      : 0;

    // Calculate average scores from assignments and quizzes
    let totalScores = 0;
    let scoreCount = 0;

    module.assignments.forEach(assignment => {
      assignment.submissions.forEach(submission => {
        if (submission.grade !== null) {
          totalScores += submission.grade;
          scoreCount++;
        }
      });
    });

    module.quizzes.forEach(quiz => {
      quiz.attempts.forEach(attempt => {
        if (attempt.score !== null) {
          totalScores += attempt.score;
          scoreCount++;
        }
      });
    });

    const averageScore = scoreCount > 0 ? totalScores / scoreCount : null;

    // Engagement rate (students who interacted with the module)
    const engagedStudents = new Set([
      ...module.lessons.flatMap(l => l.progress.map(p => p.enrollment.userId)),
      ...module.assignments.flatMap(a => a.submissions.map(s => s.userId)),
      ...module.quizzes.flatMap(q => q.attempts.map(a => a.userId)),
    ]);

    const engagementRate = totalStudents > 0
      ? (engagedStudents.size / totalStudents) * 100
      : 0;

    return {
      moduleId: module.id,
      title: module.title,
      totalStudents,
      completedStudents: completedStudents.size,
      completionRate: Math.round(completionRate * 100) / 100,
      averageTimeSpent: Math.round(averageTimeSpent * 100) / 100,
      averageScore: averageScore ? Math.round(averageScore * 100) / 100 : null,
      engagementRate: Math.round(engagementRate * 100) / 100,
      totalViews,
      lessonCount: module.lessons.length,
      assignmentCount: module.assignments.length,
      quizCount: module.quizzes.length,
    };
  }

  async getModuleLessons(id: string, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    const lessons = await this.prisma.lesson.findMany({
      where: { moduleId: id },
      include: {
        content: true,
        quizzes: true,
        attachments: true,
        progress: {
          where: {
            enrollment: {
              userId,
            },
          },
        },
      },
      orderBy: {
        order: 'asc',
      },
    });

    return lessons.map(lesson => ({
      ...lesson,
      completed: lesson.progress.length > 0 ? lesson.progress[0].completed : false,
    }));
  }

  async getModuleAssignments(id: string, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    const assignments = await this.prisma.assignment.findMany({
      where: { moduleId: id },
      include: {
        submissions: {
          where: { userId },
        },
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return assignments.map(assignment => ({
      ...assignment,
      userSubmission: assignment.submissions[0] || null,
      submissionCount: assignment._count.submissions,
    }));
  }

  async getModuleQuizzes(id: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    return this.prisma.quiz.findMany({
      where: { moduleId: id },
      include: {
        questions: true,
        attempts: {
          take: 5,
          orderBy: {
            submittedAt: 'desc',
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async publishModule(id: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    return this.prisma.courseModule.update({
      where: { id },
      data: { isPublished: true },
    });
  }

  async unpublishModule(id: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    return this.prisma.courseModule.update({
      where: { id },
      data: { isPublished: false },
    });
  }

  // Add to ModuleService class

  async getPublicCourseModules(courseId: string, userId?: string) {
  console.log('🔍 getPublicCourseModules called for course:', courseId);

  // First verify the course is public
  const course = await this.prisma.course.findFirst({
    where: {
      id: courseId,
      status: 'PUBLISHED',
      OR: [
        { isPublic: true },
        { orgId: null }
      ]
    }
  });

  console.log('📚 Course found:', course?.id, course?.title);

  if (!course) {
    throw new NotFoundException('Course not found or not public');
  }

  // Get modules for the course
  const modules = await this.prisma.courseModule.findMany({
    where: {
      courseId,
      isPublished: true,
    },
    include: {
      lessons: {
        where: { isPublished: true },
        orderBy: { order: 'asc' },
      },
      _count: {
        select: {
          lessons: true,
          assignments: true,
          quizzes: true,
        },
      },
    },
    orderBy: { order: 'asc' },
  });

  console.log(`📦 Found ${modules.length} modules`);
  console.log('📦 Module data:', JSON.stringify(modules, null, 2));

  // Check if user is enrolled (for progress tracking)
  // FIX: Change type to allow CourseEnrollment or null
  let enrollment: any = null;  // ← Use 'any' or proper type
  // Or better:
  // let enrollment: { id: string } | null = null;
  
  if (userId) {
    enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        courseId,
      },
    });
  }

  // Enrich modules with stats
  const enrichedModules = await Promise.all(
    modules.map(module => this.enrichModuleForPublic(module, enrollment))
  );

  console.log(`✅ Returning ${enrichedModules.length} enriched modules`);
  return enrichedModules;
}

  private async enrichModuleForPublic(module: any, enrollment?: any) {
  // Add debug log
  console.log('🔍 Enriching module:', module?.id, module?.title);
  
  if (!module) {
    console.log('⚠️ Module is null or undefined');
    return null;
  }

  const stats = {
    lessonCount: module._count?.lessons || 0,
    assignmentCount: module._count?.assignments || 0,
    quizCount: module._count?.quizzes || 0,
    completedLessons: 0,
    totalLessons: module._count?.lessons || 0,
    progress: 0,
  };

  // Calculate user progress if enrolled
  if (enrollment) {
    const completedLessons = await this.prisma.lessonProgress.count({
      where: {
        enrollmentId: enrollment.id,
        completed: true,
        lesson: {
          moduleId: module.id,
        },
      },
    });

    stats.completedLessons = completedLessons;
    stats.progress = stats.totalLessons > 0
      ? Math.round((completedLessons / stats.totalLessons) * 100)
      : 0;
  }

  // Return the complete module object
  const result = {
    id: module.id,
    title: module.title,
    description: module.description,
    order: module.order,
    duration: module.duration,
    isOptional: module.isOptional,
    isPublished: module.isPublished,
    lessonCount: stats.lessonCount,
    assignmentCount: stats.assignmentCount,
    quizCount: stats.quizCount,
    completedLessons: stats.completedLessons,
    totalLessons: stats.totalLessons,
    progress: stats.progress,
    lessons: module.lessons?.map((lesson: any) => ({
      id: lesson.id,
      title: lesson.title,
      type: lesson.type,
      duration: lesson.duration,
      order: lesson.order,
      isPreview: lesson.allowPreview || false,
    })) || []
  };

  console.log('✅ Enriched module result:', result.id, result.title, 'lessons:', result.lessons.length);
  return result;
}

  private async enrichModuleWithStats(module: any, userId?: string) {
    const stats = {
      lessonCount: module._count?.lessons || 0,
      assignmentCount: module._count?.assignments || 0,
      quizCount: module._count?.quizzes || 0,
      completedLessons: 0,
      totalLessons: module._count?.lessons || 0,
      progress: 0,
    };

    // Calculate user progress if userId is provided
    if (userId) {
      const enrollment = await this.prisma.courseEnrollment.findFirst({
        where: {
          userId,
          courseId: module.courseId,
        },
      });

      if (enrollment) {
        const completedLessons = await this.prisma.lessonProgress.count({
          where: {
            enrollmentId: enrollment.id,
            completed: true,
            lesson: {
              moduleId: module.id,
            },
          },
        });

        stats.completedLessons = completedLessons;
        stats.progress = stats.totalLessons > 0
          ? Math.round((completedLessons / stats.totalLessons) * 100)
          : 0;
      }
    }

    return {
      ...module,
      lessonCount: stats.lessonCount,
      assignmentCount: stats.assignmentCount,
      quizCount: stats.quizCount,
      completedLessons: stats.completedLessons,
      totalLessons: stats.totalLessons,
      progress: stats.progress,
    };
  }
}