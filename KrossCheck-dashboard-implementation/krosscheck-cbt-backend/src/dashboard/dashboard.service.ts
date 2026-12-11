import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  PLATFORM_ONLY_PERMISSION_NAMES,
  SYSTEM_ADMIN_PERMISSION,
} from '../config/system-permissions.config';

type DashboardAccess = {
  userId: string;
  orgId: string | null;
  scope: 'PLATFORM' | 'ORGANIZATION' | 'PERSONAL';
  organization: null | { id: string; name: string; slug: string; isSystem: boolean };
  role: null | { id: string; name: string };
  permissions: Set<string>;
  isSystemAdmin: boolean;
};

const WIDGET_PERMISSIONS: Record<string, string[]> = {
  members: ['MEMBER_MANAGE', 'MEMBER_INVITE'],
  analytics: ['ANALYTICS_VIEW'],
  examinations: ['EXAM_READ', 'EXAM_CREATE', 'EXAM_UPDATE', 'EXAM_PUBLISH', 'EXAM_GRADE', 'EXAM_REVIEW'],
  questions: ['QUESTION_READ', 'QUESTION_CREATE', 'QUESTION_UPDATE'],
  academic: ['ACADEMIC_READ', 'ACADEMIC_CREATE', 'ACADEMIC_UPDATE', 'MANAGE_SUBJECTS'],
  courses: ['COURSE_READ', 'COURSE_CREATE', 'COURSE_UPDATE', 'COURSE_VIEW_STATISTICS'],
  finance: ['TRANSACTION_READ', 'TRANSACTION_STATS_VIEW', 'BILLING_OVERVIEW_VIEW'],
  subscriptions: ['BILLING_OVERVIEW_VIEW'],
  agents: ['AGENT_VIEW', 'AGENT_MANAGE', 'AGENT_APPROVE'],
  projecthub: ['PROJECTHUB_READ', 'PROJECTHUB_MANAGE', 'PROJECTHUB_VERIFY', 'PROJECTHUB_REVIEW'],
  feedback: ['FEEDBACK_READ', 'FEEDBACK_MANAGE', 'FEEDBACK_STATS_VIEW'],
  pastQuestions: ['PAST_QUESTIONS_REVIEW'],
};

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveAccess(request: any): Promise<DashboardAccess> {
    const userId = request?.user?.id;
    if (!userId) throw new ForbiddenException('Authenticated user required');

    const requestedOrgId = typeof request?.user?.activeOrgId === 'string'
      ? request.user.activeOrgId
      : null;
    const memberships = await this.prisma.membership.findMany({
      where: { userId, status: 'ACTIVE', ...(requestedOrgId ? { orgId: requestedOrgId } : {}) },
      orderBy: [{ isDefault: 'desc' }, { joinedAt: 'asc' }],
      include: {
        org: true,
        role: { include: { rolePermissions: { include: { permission: true } } } },
      },
    });
    const membership = requestedOrgId
      ? memberships.find((item) => item.orgId === requestedOrgId) ?? null
      : memberships.find((item) => item.org?.id === item.orgId && item.role?.orgId === item.orgId) ?? null;

    if (!membership) {
      if (requestedOrgId) throw new ForbiddenException('Invalid active organization membership');
      return {
        userId, orgId: null, scope: 'PERSONAL', organization: null, role: null,
        permissions: new Set<string>(), isSystemAdmin: false,
      };
    }

    if (!membership.org || !membership.role || membership.role.orgId !== membership.orgId) {
      throw new ForbiddenException('Invalid active organization or role context');
    }

    const assigned = membership.role.rolePermissions ?? [];
    const isSystemAdmin = membership.org.isSystem === true && assigned.some((rp) =>
      rp.permission?.name === SYSTEM_ADMIN_PERMISSION && rp.permission?.orgId === null,
    );
    if (membership.org.isSystem && !isSystemAdmin) {
      throw new ForbiddenException('System Administrator access required');
    }

    const permissions = new Set<string>(assigned
      .filter((rp) =>
        rp.permission &&
        !PLATFORM_ONLY_PERMISSION_NAMES.has(rp.permission.name) &&
        (rp.permission.orgId === null || rp.permission.orgId === membership.orgId),
      )
      .map((rp) => rp.permission.name));

    return {
      userId,
      orgId: membership.orgId,
      scope: membership.org.isSystem ? 'PLATFORM' : 'ORGANIZATION',
      organization: { id: membership.org.id, name: membership.org.name, slug: membership.org.slug, isSystem: membership.org.isSystem },
      role: { id: membership.role.id, name: membership.role.name },
      permissions,
      isSystemAdmin,
    };
  }

  private can(access: DashboardAccess, widget: string): boolean {
    if (access.isSystemAdmin) return true;
    if (access.scope === 'PLATFORM') return false;
    return (WIDGET_PERMISSIONS[widget] ?? []).some((permission) => access.permissions.has(permission));
  }

  private async getPersonal(access: DashboardAccess) {
    const [attempts, results, recentResults, wallet, agentProfile, creatorProfile] = await Promise.all([
      this.prisma.examAttempt.count({ where: { userId: access.userId } }),
      this.prisma.examResult.aggregate({
        where: { attempt: { userId: access.userId } },
        _count: { _all: true },
        _avg: { percentage: true },
      }),
      this.prisma.examResult.findMany({
        where: { attempt: { userId: access.userId } },
        orderBy: { createdAt: 'desc' }, take: 5,
        select: { id: true, examId: true, score: true, percentage: true, passed: true, createdAt: true, exam: { select: { title: true } } },
      }),
      this.prisma.wallet.findUnique({ where: { userId: access.userId }, select: { balance: true, currency: true, status: true } }),
      this.prisma.agentProfile.findUnique({ where: { userId: access.userId }, select: { status: true, kycStatus: true, totalSales: true, totalCommission: true, referralCode: true } }),
      this.prisma.hubCreatorProfile.findUnique({ where: { userId: access.userId }, select: { id: true, isVerified: true, totalEarnings: true, completedOrders: true, averageRating: true, totalReviews: true } }),
    ]);
    const passed = await this.prisma.examResult.count({ where: { attempt: { userId: access.userId }, passed: true } });
    return {
      attempts,
      completedExams: results._count._all,
      passedExams: passed,
      failedExams: results._count._all - passed,
      averageScore: results._avg.percentage ?? 0,
      passRate: results._count._all ? Math.round((passed / results._count._all) * 10000) / 100 : 0,
      wallet: wallet ? { balance: Number(wallet.balance), currency: wallet.currency, status: wallet.status } : null,
      agent: agentProfile ? { status: agentProfile.status, kycStatus: agentProfile.kycStatus, totalSales: Number(agentProfile.totalSales), totalCommission: Number(agentProfile.totalCommission), referralCode: agentProfile.referralCode } : null,
      creator: creatorProfile ? { isVerified: creatorProfile.isVerified, totalEarnings: Number(creatorProfile.totalEarnings), completedOrders: creatorProfile.completedOrders, averageRating: creatorProfile.averageRating, totalReviews: creatorProfile.totalReviews } : null,
      recentResults: recentResults.map((result) => ({
        id: result.id, examId: result.examId, examTitle: result.exam.title,
        score: result.score, percentage: result.percentage, passed: result.passed,
        completedAt: result.createdAt,
      })),
    };
  }

  private async getPlatformWidgets(widgets: string[]) {
    const output: Record<string, any> = {};
    if (widgets.includes('members')) {
      const [users, organizations, activeOrganizations, memberships] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.organization.count({ where: { isSystem: false, deletedAt: null } }),
        this.prisma.organization.count({ where: { isSystem: false, status: 'ACTIVE', deletedAt: null } }),
        this.prisma.membership.count({ where: { status: 'ACTIVE' } }),
      ]);
      output.members = { totalUsers: users, totalOrganizations: organizations, activeOrganizations, activeMemberships: memberships };
    }
    if (widgets.includes('analytics') || widgets.includes('examinations')) {
      const [exams, attempts, results, publishedExams] = await Promise.all([
        this.prisma.exam.count(), this.prisma.examAttempt.count(), this.prisma.examResult.count(),
        this.prisma.exam.count({ where: { status: 'PUBLISHED' } }),
      ]);
      output.examinations = { totalExams: exams, publishedExams, totalAttempts: attempts, completedResults: results };
      if (widgets.includes('analytics')) {
        const passed = await this.prisma.examResult.count({ where: { passed: true } });
        output.analytics = { totalAttempts: attempts, completedResults: results, passedResults: passed, passRate: results ? Math.round((passed / results) * 10000) / 100 : 0 };
      }
    }
    if (widgets.includes('subscriptions')) {
      const [total, active, pastDue] = await Promise.all([
        this.prisma.subscription.count(),
        this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
        this.prisma.subscription.count({ where: { status: 'PAST_DUE' } }),
      ]);
      output.subscriptions = { total, active, pastDue };
    }
    if (widgets.includes('finance')) {
      const [payments, invoices] = await Promise.all([
        this.prisma.payment.count({ where: { status: 'COMPLETED' } }),
        this.prisma.invoice.count(),
      ]);
      output.finance = { completedPayments: payments, totalInvoices: invoices };
    }
    if (widgets.includes('agents')) {
      const [total, pending, approved] = await Promise.all([
        this.prisma.agentProfile.count(),
        this.prisma.agentProfile.count({ where: { status: 'PENDING' } }),
        this.prisma.agentProfile.count({ where: { status: 'APPROVED' } }),
      ]);
      output.agents = { total, pending, approved };
    }
    if (widgets.includes('projecthub')) {
      const [projects, creators, pendingVerifications, openDisputes] = await Promise.all([
        this.prisma.hubProject.count(),
        this.prisma.hubCreatorProfile.count(),
        this.prisma.hubCreatorVerification.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } } }),
        this.prisma.hubDispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      ]);
      output.projecthub = { projects, creators, pendingVerifications, openDisputes };
    }
    if (widgets.includes('feedback')) {
      const [total, newItems, unresolved] = await Promise.all([
        this.prisma.feedback.count(),
        this.prisma.feedback.count({ where: { status: 'new' } }),
        this.prisma.feedback.count({ where: { status: { not: 'resolved' } } }),
      ]);
      output.feedback = { total, newItems, unresolved };
    }
    if (widgets.includes('pastQuestions')) {
      const [total, pending, approved] = await Promise.all([
        this.prisma.pastQuestion.count(),
        this.prisma.pastQuestion.count({ where: { status: 'PENDING_REVIEW' } }),
        this.prisma.pastQuestion.count({ where: { status: 'APPROVED' } }),
      ]);
      output.pastQuestions = { total, pending, approved };
    }
    return output;
  }

  private async getOrganizationWidgets(access: DashboardAccess, widgets: string[]) {
    const orgId = access.orgId!;
    const output: Record<string, any> = {};
    if (widgets.includes('members')) {
      const [members, activeMembers, pendingInvitations] = await Promise.all([
        this.prisma.membership.count({ where: { orgId, status: 'ACTIVE', org: { id: orgId }, role: { orgId } } }),
        this.prisma.membership.count({ where: { orgId, status: 'ACTIVE', org: { id: orgId }, role: { orgId }, user: { status: 'ACTIVE' } } }),
        this.prisma.organizationInvitation.count({ where: { orgId, status: 'PENDING' } }),
      ]);
      output.members = { total: members, active: activeMembers, pendingInvitations };
    }
    if (widgets.includes('analytics') || widgets.includes('examinations')) {
      const [exams, publishedExams, attempts, results, passed] = await Promise.all([
        this.prisma.exam.count({ where: { orgId } }),
        this.prisma.exam.count({ where: { orgId, status: 'PUBLISHED' } }),
        this.prisma.examAttempt.count({ where: { exam: { orgId } } }),
        this.prisma.examResult.count({ where: { exam: { orgId } } }),
        this.prisma.examResult.count({ where: { exam: { orgId }, passed: true } }),
      ]);
      if (widgets.includes('examinations')) output.examinations = { totalExams: exams, publishedExams, totalAttempts: attempts, completedResults: results };
      if (widgets.includes('analytics')) output.analytics = { totalAttempts: attempts, completedResults: results, passedResults: passed, passRate: results ? Math.round((passed / results) * 10000) / 100 : 0 };
    }
    if (widgets.includes('questions')) {
      const [total, active] = await Promise.all([
        this.prisma.question.count({ where: { orgId } }),
        this.prisma.question.count({ where: { orgId, isActive: true } }),
      ]);
      output.questions = { total, active };
    }
    if (widgets.includes('academic')) {
      const [sessions, classes, subjects] = await Promise.all([
        this.prisma.academicSession.count({ where: { orgId } }),
        this.prisma.academicClass.count({ where: { orgId } }),
        this.prisma.academicSubject.count({ where: { orgId } }),
      ]);
      output.academic = { sessions, classes, subjects };
    }
    if (widgets.includes('courses')) {
      const [total, published, students] = await Promise.all([
        this.prisma.course.count({ where: { orgId } }),
        this.prisma.course.count({ where: { orgId, status: 'PUBLISHED' } }),
        this.prisma.course.aggregate({ where: { orgId }, _sum: { totalStudents: true } }),
      ]);
      output.courses = { total, published, students: students._sum.totalStudents ?? 0 };
    }
    if (widgets.includes('subscriptions')) {
      const [total, active, pastDue] = await Promise.all([
        this.prisma.subscription.count({ where: { orgId } }),
        this.prisma.subscription.count({ where: { orgId, status: 'ACTIVE' } }),
        this.prisma.subscription.count({ where: { orgId, status: 'PAST_DUE' } }),
      ]);
      output.subscriptions = { total, active, pastDue };
    }
    if (widgets.includes('finance')) {
      const [invoices, paidInvoices, payments] = await Promise.all([
        this.prisma.invoice.count({ where: { subscription: { orgId } } }),
        this.prisma.invoice.count({ where: { subscription: { orgId }, status: 'PAID' } }),
        this.prisma.payment.count({ where: { status: 'COMPLETED', invoice: { subscription: { orgId } } } }),
      ]);
      output.finance = { invoices, paidInvoices, completedPayments: payments };
    }
    if (widgets.includes('agents')) {
      const [total, pending, approved] = await Promise.all([
        this.prisma.agentProfile.count({ where: { orgId } }),
        this.prisma.agentProfile.count({ where: { orgId, status: 'PENDING' } }),
        this.prisma.agentProfile.count({ where: { orgId, status: 'APPROVED' } }),
      ]);
      output.agents = { total, pending, approved };
    }
    if (widgets.includes('projecthub')) {
      const [projects, creators] = await Promise.all([
        this.prisma.hubProject.count({ where: { orgId } }),
        this.prisma.hubCreatorProfile.count({ where: { orgId } }),
      ]);
      output.projecthub = { projects, creators };
    }
    return output;
  }

  async getOverview(request: any) {
    const access = await this.resolveAccess(request);
    const personal = await this.getPersonal(access);
    const visibleWidgets = Object.keys(WIDGET_PERMISSIONS).filter((widget) => this.can(access, widget));
    const widgets = access.scope === 'PLATFORM'
      ? await this.getPlatformWidgets(visibleWidgets)
      : access.scope === 'ORGANIZATION'
        ? await this.getOrganizationWidgets(access, visibleWidgets)
        : {};

    const recentAudit = access.isSystemAdmin
      ? await this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8, select: { id: true, action: true, entityType: true, createdAt: true, user: { select: { firstName: true, lastName: true } } } })
      : access.orgId && access.permissions.has('ANALYTICS_VIEW')
        ? await this.prisma.auditLog.findMany({ where: { orgId: access.orgId }, orderBy: { createdAt: 'desc' }, take: 8, select: { id: true, action: true, entityType: true, createdAt: true, user: { select: { firstName: true, lastName: true } } } })
        : [];

    return {
      scope: access.scope,
      organization: access.organization,
      role: access.role,
      isSystemAdmin: access.isSystemAdmin,
      visibleWidgets,
      widgets,
      personal,
      recentActivity: recentAudit.map((log) => ({
        id: log.id, action: log.action, entityType: log.entityType, createdAt: log.createdAt,
        actor: log.user ? [log.user.firstName, log.user.lastName].filter(Boolean).join(' ') || 'Member' : 'System',
      })),
      generatedAt: new Date().toISOString(),
    };
  }
}
