// src/analytics/analytics.service.ts
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SectorAnalyticsDto, ExamStatDto } from './dto/sector-analytics.dto';
import { ExamAnalyticsDto, QuestionStatDto } from './dto/exam-analytics.dto';
import {
  UserAnalyticsDto,
  ExamPerformanceDto,
  RecentAttemptDto,
} from './dto/user-analytics.dto';

const SYSTEM_ADMIN_PERMISSION = 'SYSTEM_ADMIN';
const ORG_ANALYTICS_PERMISSION = 'ANALYTICS_VIEW';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve authorization from the authenticated user's active organization.
   * No role-name checks are used. A platform administrator must hold the
   * global SYSTEM_ADMIN permission through an active System Platform membership.
   */
  private async resolveAccess(request: any) {
    const userId = request?.user?.id;
    if (!userId) {
      throw new ForbiddenException('Authenticated user required');
    }

    const requestedOrgId =
      typeof request?.user?.activeOrgId === 'string'
        ? request.user.activeOrgId
        : null;
    let activeOrgId: string | null = requestedOrgId;

    // Match getProfile(): prefer the default active membership, then the
    // first valid active membership when the JWT has no selected org.
    const memberships = await this.prisma.membership.findMany({
      where: {
        userId,
        status: 'ACTIVE',
        ...(requestedOrgId ? { orgId: requestedOrgId } : {}),
      },
      orderBy: { isDefault: 'desc' },
      include: {
        org: true,
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    const membership = requestedOrgId
      ? (memberships.find((item) => item.orgId === requestedOrgId) ?? null)
      : (memberships.find(
          (item) =>
            item.org?.id === item.orgId && item.role?.orgId === item.orgId,
        ) ?? null);

    if (!membership) {
      if (requestedOrgId) {
        throw new ForbiddenException('Invalid active organization membership');
      }

      return {
        userId,
        activeOrgId: null as string | null,
        isSystemAdmin: false,
        canManageAnalytics: false,
      };
    }

    activeOrgId = membership.orgId;

    if (
      membership.org?.id !== activeOrgId ||
      membership.role?.orgId !== activeOrgId
    ) {
      throw new ForbiddenException('Invalid active organization membership');
    }

    const assignments = membership.role.rolePermissions ?? [];

    const isSystemAdmin = Boolean(
      membership.org.isSystem &&
        assignments.some(
          (rp) =>
            rp.permission?.name === SYSTEM_ADMIN_PERMISSION &&
            rp.permission?.orgId === null,
        ),
    );

    if (membership.org.isSystem && !isSystemAdmin) {
      throw new ForbiddenException('System Administrator access required');
    }

    const canManageAnalytics =
      isSystemAdmin ||
      (!membership.org.isSystem &&
        assignments.some(
          (rp) =>
            rp.permission?.name === ORG_ANALYTICS_PERMISSION &&
            (rp.permission?.orgId === null ||
              rp.permission?.orgId === activeOrgId),
        ));

    return {
      userId,
      activeOrgId,
      isSystemAdmin,
      canManageAnalytics,
    };
  }

  /**
   * Scope aggregate attempts to the active tenant's members.
   * System administrators can inspect platform-wide aggregates.
   * Ordinary learners can only inspect their own attempts.
   */
  private async attemptScope(
    access: any,
  ): Promise<Prisma.ExamAttemptWhereInput> {
    if (access.isSystemAdmin) {
      return {};
    }

    if (access.canManageAnalytics && access.activeOrgId) {
      const memberships = await this.prisma.membership.findMany({
        where: {
          orgId: access.activeOrgId,
          status: 'ACTIVE',
        },
        select: {
          userId: true,
          org: { select: { id: true } },
          role: { select: { orgId: true } },
        },
      });

      const validUserIds = memberships
        .filter(
          (membership) =>
            membership.org?.id === access.activeOrgId &&
            membership.role?.orgId === access.activeOrgId,
        )
        .map((membership) => membership.userId);

      return {
        userId: {
          in: validUserIds,
        },
      };
    }

    return { userId: access.userId };
  }

  private assertResourceOrganization(
    resourceOrgId: string | null,
    access: any,
  ) {
    if (access.isSystemAdmin) {
      return;
    }

    if (resourceOrgId && resourceOrgId !== access.activeOrgId) {
      throw new ForbiddenException(
        'This resource does not belong to your active organization',
      );
    }
  }

  async getSectorAnalytics(
    sectorId: string,
    request: any,
  ): Promise<SectorAnalyticsDto> {
    const access = await this.resolveAccess(request);

    const sector = await this.prisma.sector.findUnique({
      where: { id: sectorId },
      include: {
        sectorExams: {
          include: {
            exam: true,
          },
        },
      },
    });

    if (!sector) {
      throw new NotFoundException('Sector not found');
    }

    this.assertResourceOrganization(sector.orgId, access);

    const examStats: ExamStatDto[] = [];
    let totalAttempts = 0;
    let totalPassed = 0;
    let totalScore = 0;

    // Resolve the attempt scope once instead of querying memberships per exam.
    const attemptScope = await this.attemptScope(access);

    for (const sectorExam of sector.sectorExams) {
      const exam = sectorExam.exam;

      // Do not mix tenant-owned exams into another organization's analytics.
      if (
        !access.isSystemAdmin &&
        ((access.canManageAnalytics && exam.orgId !== access.activeOrgId) ||
          (exam.orgId !== null && exam.orgId !== access.activeOrgId))
      ) {
        continue;
      }

      const attempts = await this.prisma.examAttempt.findMany({
        where: {
          examId: exam.id,
          status: 'COMPLETED',
          ...attemptScope,
        },
        include: { result: true },
      });

      const passed = attempts.filter(
        (attempt) => attempt.result?.passed,
      ).length;

      examStats.push({
        examId: exam.id,
        examTitle: exam.title,
        attempts: attempts.length,
        passed,
        passRate: attempts.length > 0 ? (passed / attempts.length) * 100 : 0,
      });

      totalAttempts += attempts.length;
      totalPassed += passed;

      for (const attempt of attempts) {
        if (attempt.result?.percentage != null) {
          totalScore += attempt.result.percentage;
        }
      }
    }

    const averageScore = totalAttempts > 0 ? totalScore / totalAttempts : 0;
    const passRate =
      totalAttempts > 0 ? (totalPassed / totalAttempts) * 100 : 0;

    return {
      sectorId,
      sectorName: sector.name,
      totalExams: examStats.length,
      totalAttempts,
      totalPassed,
      averageScore: Math.round(averageScore * 100) / 100,
      passRate: Math.round(passRate * 100) / 100,
      examStats,
      lastUpdated: new Date(),
    };
  }

  async getExamAnalytics(
    examId: string,
    request: any,
  ): Promise<ExamAnalyticsDto> {
    const access = await this.resolveAccess(request);

    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        orgId: true,
        title: true,
      },
    });

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    this.assertResourceOrganization(exam.orgId, access);

    if (
      access.canManageAnalytics &&
      !access.isSystemAdmin &&
      exam.orgId !== access.activeOrgId
    ) {
      throw new ForbiddenException(
        'Organization managers can only view analytics for their own organization exams',
      );
    }

    const attempts = await this.prisma.examAttempt.findMany({
      where: {
        examId,
        status: 'COMPLETED',
        ...(await this.attemptScope(access)),
      },
      include: {
        result: true,
        answers: {
          include: { question: true },
        },
      },
    });

    const questionStats: Record<string, QuestionStatDto> = {};
    let totalScore = 0;

    for (const attempt of attempts) {
      if (attempt.result?.score != null) {
        totalScore += attempt.result.score;
      }

      for (const answer of attempt.answers) {
        const questionId = answer.questionId;

        if (!questionStats[questionId]) {
          questionStats[questionId] = {
            questionId,
            questionText: answer.question.text,
            totalAttempts: 0,
            correctAttempts: 0,
            correctPercentage: 0,
          };
        }

        questionStats[questionId].totalAttempts++;

        if (answer.isCorrect) {
          questionStats[questionId].correctAttempts++;
        }
      }
    }

    const questionAnalytics = Object.values(questionStats).map((question) => ({
      ...question,
      correctPercentage:
        question.totalAttempts > 0
          ? (question.correctAttempts / question.totalAttempts) * 100
          : 0,
    }));

    const passed = attempts.filter((attempt) => attempt.result?.passed).length;

    return {
      examId,
      examTitle: exam.title,
      totalAttempts: attempts.length,
      averageScore:
        attempts.length > 0
          ? Math.round((totalScore / attempts.length) * 100) / 100
          : 0,
      passRate: attempts.length > 0 ? (passed / attempts.length) * 100 : 0,
      questionAnalytics,
    };
  }

  async getUserAnalytics(
    userId: string,
    request: any,
  ): Promise<UserAnalyticsDto> {
    const access = await this.resolveAccess(request);

    if (userId !== access.userId && !access.canManageAnalytics) {
      throw new ForbiddenException('You can only view your own analytics');
    }

    if (userId !== access.userId && access.activeOrgId) {
      const targetMembership = await this.prisma.membership.findFirst({
        where: {
          userId,
          orgId: access.activeOrgId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          org: { select: { id: true } },
          role: { select: { orgId: true } },
        },
      });

      const hasValidTargetMembership =
        targetMembership?.org?.id === access.activeOrgId &&
        targetMembership?.role?.orgId === access.activeOrgId;

      if (!hasValidTargetMembership && !access.isSystemAdmin) {
        throw new ForbiddenException(
          'This user is not an active member of your organization',
        );
      }
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        examAttempts: {
          where: {
            status: 'COMPLETED',
            ...(access.isSystemAdmin
              ? {}
              : access.activeOrgId
                ? {
                    exam:
                      userId !== access.userId && access.canManageAnalytics
                        ? { orgId: access.activeOrgId }
                        : {
                            OR: [
                              { orgId: access.activeOrgId },
                              { orgId: null },
                            ],
                          },
                  }
                : {}),
          },
          include: {
            exam: true,
            result: true,
          },
          orderBy: { completedAt: 'desc' },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const attempts = user.examAttempts;
    const passedAttempts = attempts.filter((attempt) => attempt.result?.passed);
    const examStats: Record<string, ExamPerformanceDto> = {};

    for (const attempt of attempts) {
      const examId = attempt.examId;

      if (!examStats[examId]) {
        examStats[examId] = {
          examId,
          examTitle: attempt.exam.title,
          attempts: 0,
          passed: 0,
          bestScore: 0,
        };
      }

      examStats[examId].attempts++;

      if (attempt.result?.passed) {
        examStats[examId].passed++;
      }

      if (
        attempt.result?.percentage != null &&
        attempt.result.percentage > examStats[examId].bestScore
      ) {
        examStats[examId].bestScore = attempt.result.percentage;
      }
    }

    const recentAttempts: RecentAttemptDto[] = attempts
      .slice(0, 10)
      .map((attempt) => ({
        examId: attempt.examId,
        examTitle: attempt.exam.title,
        score: attempt.result?.score ?? 0,
        percentage: attempt.result?.percentage ?? 0,
        passed: attempt.result?.passed ?? false,
        completedAt: attempt.completedAt ?? new Date(),
      }));

    return {
      userId,
      totalExamsTaken: attempts.length,
      totalExamsPassed: passedAttempts.length,
      passRate:
        attempts.length > 0
          ? (passedAttempts.length / attempts.length) * 100
          : 0,
      recentAttempts,
      examPerformance: Object.values(examStats),
    };
  }

  /**
   * Permission-scoped dashboard overview.
   * Platform admins see platform data, analytics managers see their tenant,
   * and ordinary users see only their own learning data.
   */
  async getDashboardOverview(
    request: any,
    filters: {
      startDate?: string;
      endDate?: string;
    } = {},
  ) {
    const access = await this.resolveAccess(request);

    const parseDate = (value: string | undefined, endOfDay = false) => {
      if (!value) return undefined;

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException(`Invalid date filter: ${value}`);
      }

      if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        date.setUTCHours(23, 59, 59, 999);
      }

      return date;
    };

    const startDate = parseDate(filters.startDate);
    const endDate = parseDate(filters.endDate, true);

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException('startDate must not be after endDate');
    }

    const dateFilter = {
      ...(startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    };

    const isPlatform = access.isSystemAdmin;
    const isTenantManager =
      !isPlatform && access.canManageAnalytics && !!access.activeOrgId;

    const membershipWhere: Prisma.MembershipWhereInput = isPlatform
      ? { status: 'ACTIVE' }
      : isTenantManager
        ? { orgId: access.activeOrgId as string, status: 'ACTIVE' }
        : { userId: access.userId, status: 'ACTIVE' };

    const subscriptionWhere: Prisma.SubscriptionWhereInput = isPlatform
      ? {}
      : isTenantManager
        ? { orgId: access.activeOrgId }
        : { userId: access.userId };

    const examWhere: Prisma.ExamWhereInput = isPlatform
      ? {}
      : isTenantManager
        ? { orgId: access.activeOrgId }
        : { attempts: { some: { userId: access.userId } } };

    const attemptWhere = await this.attemptScope(access);

    if (isTenantManager) {
      attemptWhere.exam = { orgId: access.activeOrgId };
    }

    const resultWhere: Prisma.ExamResultWhereInput = {
      attempt: attemptWhere,
      ...dateFilter,
    };

    const paymentScope: Prisma.SubscriptionWhereInput = isPlatform
      ? {}
      : isTenantManager
        ? { orgId: access.activeOrgId }
        : { userId: access.userId };

    const paymentWhere: Prisma.PaymentWhereInput = {
      status: 'COMPLETED',
      paidAt: {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      },
      invoice: {
        is: {
          subscription: {
            is: paymentScope,
          },
        },
      },
    };

    const activityWhere: Prisma.AuditLogWhereInput = isPlatform
      ? {}
      : isTenantManager
        ? { orgId: access.activeOrgId }
        : { userId: access.userId };

    const [
      totalUsers,
      totalOrganizations,
      totalExams,
      totalAttempts,
      totalSubscriptions,
      totalResults,
      passedResults,
      averageResult,
      payments,
      recentActivity,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { memberships: { some: membershipWhere } },
      }),
      isPlatform
        ? this.prisma.organization.count({ where: { deletedAt: null } })
        : Promise.resolve(isTenantManager ? 1 : 0),
      this.prisma.exam.count({ where: examWhere }),
      this.prisma.examAttempt.count({
        where: { ...attemptWhere, ...dateFilter },
      }),
      this.prisma.subscription.count({
        where: subscriptionWhere,
      }),
      this.prisma.examResult.count({ where: resultWhere }),
      this.prisma.examResult.count({
        where: { ...resultWhere, passed: true },
      }),
      this.prisma.examResult.aggregate({
        where: resultWhere,
        _avg: { percentage: true },
      }),
      this.prisma.payment.findMany({
        where: paymentWhere,
        select: {
          amount: true,
          invoice: { select: { currency: true } },
        },
      }),
      this.prisma.auditLog.findMany({
        where: {
          ...activityWhere,
          ...(startDate || endDate
            ? {
                createdAt: {
                  ...(startDate ? { gte: startDate } : {}),
                  ...(endDate ? { lte: endDate } : {}),
                },
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          createdAt: true,
          user: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      }),
    ]);

    const revenueByCurrency: Record<string, number> = {};
    for (const payment of payments) {
      const currency = payment.invoice.currency || 'UNKNOWN';
      revenueByCurrency[currency] =
        (revenueByCurrency[currency] || 0) + Number(payment.amount);
    }

    const revenue = Object.entries(revenueByCurrency).map(
      ([currency, amount]) => ({
        currency,
        amount: Number(amount.toFixed(2)),
      }),
    );

    return {
      scope: isPlatform
        ? 'PLATFORM'
        : isTenantManager
          ? 'ORGANIZATION'
          : 'PERSONAL',
      filters: {
        startDate: startDate?.toISOString() ?? null,
        endDate: endDate?.toISOString() ?? null,
      },
      metrics: {
        totalUsers,
        totalOrganizations,
        totalExams,
        totalAttempts,
        totalSubscriptions,
        totalResults,
        passedResults,
        failedResults: totalResults - passedResults,
        passRate:
          totalResults > 0
            ? Number(((passedResults / totalResults) * 100).toFixed(2))
            : 0,
        averageScore: Number((averageResult._avg.percentage ?? 0).toFixed(2)),
        revenue,
      },
      recentActivity,
    };
  }
}
