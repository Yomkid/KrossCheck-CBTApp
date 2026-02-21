// src/activities/activities.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { 
  ActivityDto, 
  ActivitiesResponseDto, 
  ActivityUserDto, 
  ActivityExamDto,
  ActivityMetadataDto 
} from './dto/activity.dto';
import { RecentActivityDto } from './dto/recent-activity.dto';

@Injectable()
export class ActivitiesService {
  constructor(private prisma: PrismaService) {}

  async getSectorActivities(
    sectorId: string, 
    limit: number = 20, 
    page: number = 1,
    type?: string
  ): Promise<ActivitiesResponseDto> {
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      exam: {
        sectorExams: {
          some: {
            sectorId
          }
        }
      }
    };

    // Filter by activity type if specified
    if (type) {
      if (type === 'EXAM_STARTED') {
        where.status = 'IN_PROGRESS';
      } else if (type === 'EXAM_COMPLETED') {
        where.status = 'COMPLETED';
      }
    }

    const activities = await this.prisma.examAttempt.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        exam: {
          select: {
            id: true,
            title: true,
            duration: true,
            passingScore: true
          }
        },
        result: true
      },
      orderBy: {
        ...(type === 'EXAM_STARTED' ? { startedAt: 'desc' } : { completedAt: 'desc' })
      },
      skip,
      take: limit
    });

    const total = await this.prisma.examAttempt.count({ where });

    // Transform activities into DTO format
    const formattedActivities: ActivityDto[] = activities.map(activity => {
      const activityType = activity.status === 'IN_PROGRESS' ? 'EXAM_STARTED' : 'EXAM_COMPLETED';
      
      // Safely access metadata
      let timeSpent = undefined;
      if (activity.result?.metadata && typeof activity.result.metadata === 'object') {
        const metadata = activity.result.metadata as any;
        timeSpent = metadata.timeSpent;
      }

      const userDto: ActivityUserDto = {
        id: activity.user.id,
        firstName: activity.user.firstName,
        lastName: activity.user.lastName,
        email: activity.user.email,
        avatar: activity.user.avatar
      };

      const examDto: ActivityExamDto = {
        id: activity.exam.id,
        title: activity.exam.title,
        duration: activity.exam.duration,
        passingScore: activity.exam.passingScore
      };

      const metadataDto: ActivityMetadataDto = {
        score: activity.result?.score || undefined,
        percentage: activity.result?.percentage || undefined,
        passed: activity.result?.passed || undefined,
        startedAt: activity.startedAt,
        completedAt: activity.completedAt,
        duration: timeSpent
      };

      return {
        id: activity.id,
        type: activityType,
        user: userDto,
        exam: examDto,
        metadata: metadataDto,
        timestamp: activityType === 'EXAM_STARTED' ? activity.startedAt : activity.completedAt || activity.startedAt
      };
    });

    return {
      data: formattedActivities,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getExamActivities(
    examId: string, 
    limit: number = 20, 
    page: number = 1
  ): Promise<ActivitiesResponseDto> {
    const skip = (page - 1) * limit;

    const activities = await this.prisma.examAttempt.findMany({
      where: {
        examId
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        },
        exam: {
          select: {
            id: true,
            title: true,
            duration: true,
            passingScore: true
          }
        },
        result: true
      },
      orderBy: {
        completedAt: 'desc'
      },
      skip,
      take: limit
    });

    const total = await this.prisma.examAttempt.count({
      where: { examId }
    });

    const formattedActivities: ActivityDto[] = activities.map(activity => {
      const userDto: ActivityUserDto = {
        id: activity.user.id,
        firstName: activity.user.firstName,
        lastName: activity.user.lastName,
        email: activity.user.email,
        avatar: activity.user.avatar
      };

      const examDto: ActivityExamDto = {
        id: activity.exam.id,
        title: activity.exam.title,
        duration: activity.exam.duration,
        passingScore: activity.exam.passingScore
      };

      const metadataDto: ActivityMetadataDto = {
        score: activity.result?.score || undefined,
        percentage: activity.result?.percentage || undefined,
        passed: activity.result?.passed || undefined,
        startedAt: activity.startedAt,
        completedAt: activity.completedAt
      };

      return {
        id: activity.id,
        type: 'EXAM_COMPLETED',
        user: userDto,
        exam: examDto,
        metadata: metadataDto,
        timestamp: activity.completedAt || activity.startedAt
      };
    });

    return {
      data: formattedActivities,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getUserActivities(
    userId: string, 
    limit: number = 20, 
    page: number = 1
  ): Promise<ActivitiesResponseDto> {
    const skip = (page - 1) * limit;

    // Get exam attempts
    const examActivities = await this.prisma.examAttempt.findMany({
      where: {
        userId
      },
      include: {
        exam: {
          select: {
            id: true,
            title: true,
            duration: true,
            passingScore: true
          }
        },
        result: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true
          }
        }
      },
      orderBy: {
        startedAt: 'desc'
      },
      skip,
      take: limit
    });

    // Get course enrollments if model exists
    let courseActivities: any[] = [];
    try {
      const prismaAny = this.prisma as any;
      if (prismaAny.courseEnrollment) {
        courseActivities = await prismaAny.courseEnrollment.findMany({
          where: {
            userId
          },
          include: {
            course: {
              select: {
                id: true,
                title: true
              }
            },
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatar: true
              }
            }
          },
          orderBy: {
            startedAt: 'desc'
          },
          skip,
          take: limit
        }) || [];
      }
    } catch (error) {
      // CourseEnrollment model might not exist yet
      console.log('CourseEnrollment model not available');
    }

    // Transform exam activities
    const examDtos: ActivityDto[] = examActivities.map(activity => {
      const userDto: ActivityUserDto = {
        id: activity.user.id,
        firstName: activity.user.firstName,
        lastName: activity.user.lastName,
        email: activity.user.email,
        avatar: activity.user.avatar
      };

      const examDto: ActivityExamDto = {
        id: activity.exam.id,
        title: activity.exam.title,
        duration: activity.exam.duration,
        passingScore: activity.exam.passingScore
      };

      const metadataDto: ActivityMetadataDto = {
        score: activity.result?.score || undefined,
        percentage: activity.result?.percentage || undefined,
        passed: activity.result?.passed || undefined,
        startedAt: activity.startedAt,
        completedAt: activity.completedAt
      };

      return {
        id: activity.id,
        type: activity.status === 'IN_PROGRESS' ? 'EXAM_STARTED' : 'EXAM_COMPLETED',
        user: userDto,
        exam: examDto,
        metadata: metadataDto,
        timestamp: activity.status === 'IN_PROGRESS' ? activity.startedAt : (activity.completedAt || activity.startedAt)
      };
    });

    // Transform course activities
    const courseDtos: ActivityDto[] = courseActivities.map((c: any) => {
      const userDto: ActivityUserDto = {
        id: c.user?.id || userId,
        firstName: c.user?.firstName || null,
        lastName: c.user?.lastName || null,
        email: c.user?.email || '',
        avatar: c.user?.avatar || null
      };

      const metadataDto: ActivityMetadataDto = {
        progress: c.progress,
        status: c.status,
        startedAt: c.startedAt
      };

      return {
        id: c.id,
        type: 'COURSE_ENROLLMENT',
        user: userDto,
        metadata: metadataDto,
        timestamp: c.startedAt
      };
    });

    // Combine and sort all activities
    const allActivities = [...examDtos, ...courseDtos]
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);

    const examTotal = await this.prisma.examAttempt.count({ where: { userId } });
    
    // Get course enrollment total if model exists
    let courseTotal = 0;
    try {
      const prismaAny = this.prisma as any;
      if (prismaAny.courseEnrollment) {
        courseTotal = await prismaAny.courseEnrollment.count({ where: { userId } }) || 0;
      }
    } catch (error) {
      // Ignore error
    }

    return {
      data: allActivities,
      meta: {
        total: examTotal + courseTotal,
        page,
        limit,
        totalPages: Math.ceil((examTotal + courseTotal) / limit)
      }
    };
  }

  async getRecentActivities(limit: number = 50): Promise<RecentActivityDto[]> {
    // Get recent exam attempts across all users
    const recentExams = await this.prisma.examAttempt.findMany({
      where: {
        status: 'COMPLETED'
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true
          }
        },
        exam: {
          select: {
            id: true,
            title: true
          }
        },
        result: true
      },
      orderBy: {
        completedAt: 'desc'
      },
      take: limit
    });

    return recentExams.map(activity => ({
      id: activity.id,
      type: 'EXAM_COMPLETED',
      user: {
        id: activity.user.id,
        firstName: activity.user.firstName,
        lastName: activity.user.lastName,
        avatar: activity.user.avatar
      },
      exam: {
        id: activity.exam.id,
        title: activity.exam.title
      },
      score: activity.result?.score || 0,
      percentage: activity.result?.percentage || 0,
      passed: activity.result?.passed || false,
      timestamp: activity.completedAt || activity.startedAt
    }));
  }
}