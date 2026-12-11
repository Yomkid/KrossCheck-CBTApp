import { ForbiddenException, Injectable } from '@nestjs/common';

type ManagementSectionConfig = {
  permissions: string[];
  platformOnly?: boolean;
};

const MANAGEMENT_SECTIONS: Record<string, ManagementSectionConfig> = {
  users: {
    permissions: ['MEMBER_MANAGE', 'MEMBER_INVITE'],
  },
  organizationSettings: {
    permissions: [
      'ORG_UPDATE',
      'ROLE_READ',
      'ROLE_CREATE',
      'ROLE_UPDATE',
      'ROLE_DELETE',
    ],
  },
  organizations: {
    permissions: [
      'ORG_UPDATE',
      'ROLE_READ',
      'ROLE_CREATE',
      'ROLE_UPDATE',
      'ROLE_DELETE',
    ],
    platformOnly: true,
  },
  questions: {
    permissions: ['QUESTION_READ', 'QUESTION_CREATE', 'QUESTION_UPDATE', 'QUESTION_DELETE'],
  },
  academic: {
    permissions: [
      'ACADEMIC_READ',
      'ACADEMIC_CREATE',
      'ACADEMIC_UPDATE',
      'ACADEMIC_DELETE',
      'MANAGE_SUBJECTS',
    ],
  },
  exams: {
    permissions: [
      'EXAM_READ',
      'EXAM_CREATE',
      'EXAM_UPDATE',
      'EXAM_DELETE',
      'EXAM_PUBLISH',
      'EXAM_UNPUBLISH',
      'EXAM_GRADE',
      'EXAM_REVIEW',
      'EXAM_EXPORT',
    ],
  },
  courses: {
    permissions: [
      'COURSE_READ',
      'COURSE_CREATE',
      'COURSE_UPDATE',
      'COURSE_DELETE',
      'COURSE_PUBLISH',
      'COURSE_VIEW_STATISTICS',
    ],
  },
  finance: {
    permissions: [
      'TRANSACTION_READ',
      'TRANSACTION_STATS_VIEW',
      'BILLING_OVERVIEW_VIEW',
    ],
  },
  subscriptions: {
    permissions: ['BILLING_OVERVIEW_VIEW'],
  },
  crosscheck: {
    permissions: [],
    platformOnly: true,
  },
  agents: {
    permissions: ['AGENT_VIEW', 'AGENT_MANAGE', 'AGENT_APPROVE'],
  },
  projecthub: {
    permissions: [
      'PROJECTHUB_READ',
      'PROJECTHUB_MANAGE',
      'PROJECTHUB_VERIFY',
      'PROJECTHUB_REVIEW',
    ],
  },
  feedback: {
    permissions: ['FEEDBACK_READ', 'FEEDBACK_MANAGE', 'FEEDBACK_STATS_VIEW'],
    platformOnly: true,
  },
  pastQuestions: {
    permissions: ['PAST_QUESTIONS_REVIEW'],
    platformOnly: true,
  },
  reports: {
    permissions: ['TRANSACTION_EXPORT', 'EXAM_EXPORT'],
  },
};

@Injectable()
export class ManagementService {
  getContext(request: any) {
    const membership = request.membership;
    const organization = request.activeOrg;
    const role = request.activeRole;

    if (!membership || !organization || !role) {
      throw new ForbiddenException('Active organization context is required');
    }

    const rolePermissions = membership.role?.rolePermissions ?? [];

    const grantedPermissions = new Set<string>(
      rolePermissions
        .filter((assignment: any) => {
          const permission = assignment.permission;

          return (
            permission &&
            (permission.orgId === null ||
              permission.orgId === organization.id)
          );
        })
        .map((assignment: any) => assignment.permission.name),
    );

    const isSystemAdmin =
      organization.isSystem === true &&
      rolePermissions.some(
        (assignment: any) =>
          assignment.permission?.name === 'SYSTEM_ADMIN' &&
          assignment.permission?.orgId === null,
      );

    const sections = Object.fromEntries(
      Object.entries(MANAGEMENT_SECTIONS).map(([section, config]) => {
        const allowed =
          isSystemAdmin ||
          (!organization.isSystem &&
            !config.platformOnly &&
            config.permissions.some((permission) =>
              grantedPermissions.has(permission),
            ));

        return [section, allowed];
      }),
    ) as Record<string, boolean>;

    const canAccessManagement =
      isSystemAdmin || Object.values(sections).some(Boolean);

    if (!canAccessManagement) {
      throw new ForbiddenException(
        'You do not have permission to access management features',
      );
    }

    return {
      scope: organization.isSystem ? 'platform' : 'organization',
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        isSystem: organization.isSystem,
      },
      membership: {
        roleId: role.id,
        roleName: role.name,
      },
      access: {
        canAccessManagement: true,
        isSystemAdmin,
        sections,
        permissions: [...grantedPermissions].sort(),
      },
    };
  }
}
