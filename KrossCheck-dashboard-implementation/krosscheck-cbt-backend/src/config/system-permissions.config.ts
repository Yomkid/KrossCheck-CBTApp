// src/config/system-permissions.config.ts

export const SYSTEM_ADMIN_PERMISSION = 'SYSTEM_ADMIN' as const;

export const SYSTEM_PERMISSIONS: {
  name: string;
  description?: string;
  platformOnly?: boolean;
}[] = [
  { name: 'ORG_UPDATE', description: 'Update organization settings' },
  { name: 'ROLE_READ', description: 'View roles' },
  { name: 'ROLE_CREATE', description: 'Create roles' },
  { name: 'ROLE_UPDATE', description: 'Update roles' },
  { name: 'ROLE_DELETE', description: 'Delete roles' },
  { name: 'PERMISSION_READ', description: 'View permissions' },
  { name: 'PERMISSION_CREATE', description: 'Create permissions' },
  { name: 'PERMISSION_UPDATE', description: 'Update permissions' },
  { name: 'PERMISSION_DELETE', description: 'Delete permissions' },
  { name: 'PERMISSION_ASSIGN', description: 'Assign permissions to roles' },
  { name: 'MEMBER_INVITE', description: 'Invite members' },
  { name: 'MEMBER_MANAGE', description: 'Manage members' },
  { name: 'ANALYTICS_VIEW', description: 'View organization-wide exam and learner analytics' },
  { name: 'EXAM_READ', description: 'Read exams' },
  { name: 'EXAM_CREATE', description: 'Create exams' },
  { name: 'EXAM_UPDATE', description: 'Update exams' },
  { name: 'EXAM_DELETE', description: 'Delete exams' },
  { name: 'EXAM_PUBLISH', description: 'Publish exams' },
  { name: 'EXAM_UNPUBLISH', description: 'Unpublish exams' },
  { name: 'EXAM_ASSIGN', description: 'Assign exams to members' },
  { name: 'EXAM_UNASSIGN', description: 'Unassign exams from members' },
  { name: 'EXAM_START', description: 'Start exams' },
  { name: 'EXAM_SUBMIT', description: 'Submit exams' },
  { name: 'EXAM_GRADE', description: 'Grade exams' },
  { name: 'EXAM_REVIEW', description: 'Review exams' },
  { name: 'EXAM_EXPORT', description: 'Export exam data' },
  { name: 'EXAM_IMPORT', description: 'Import exam data' },
  { name: 'EXAM_DUPLICATE', description: 'Duplicate exams' },
  { name: 'EXAM_ARCHIVE', description: 'Archive exams' },
  { name: 'EXAM_RESTORE', description: 'Restore archived exams' },
  { name: 'EXAM_VIEW', description: 'View exam details' },
  { name: 'QUESTION_READ', description: 'Read Questions' },
  { name: 'QUESTION_CREATE', description: 'Create Questions' },
  { name: 'QUESTION_UPDATE', description: 'Update Questions' },
  { name: 'QUESTION_DELETE', description: 'Delete Questions' },
  { name: 'ATTEMPT_CREATE', description: 'Create Attempts' },
  { name: 'ATTEMPT_SUBMIT', description: 'Submit Attempts' },
  { name: 'ATTEMPT_READ', description: 'List Attempts' },
  { name: 'ATTEMPT_COMPLETE', description: 'Complete Attempts' },
  { name: 'RESULT_READ', description: 'Read Results' },
  { name: 'MENU_READ', description: 'View navigation menus' },
  { name: 'MENU_SYSTEM_CREATE', platformOnly: true, description: 'Create global, system, or org menus — platform admin only' },
  { name: 'MENU_SYSTEM_UPDATE', platformOnly: true, description: 'Update global or system menus' },
  { name: 'MENU_SYSTEM_DELETE', platformOnly: true, description: 'Delete global or system menus' },
  { name: 'MENU_ORG_UPDATE', description: 'Update org-specific menus' },
  { name: 'MENU_ORG_DELETE', description: 'Delete org-specific menus' },
  { name: 'MENU_MANAGE_VISIBILITY', description: 'Toggle menu visibility' },
  { name: 'TRANSACTION_READ', description: 'View transactions' },
  { name: 'TRANSACTION_EXPORT', description: 'Export transactions data' },
  { name: 'TRANSACTION_STATS_VIEW', description: 'View transaction statistics' },
  { name: 'TRANSACTION_MANAGE', description: 'Manage transactions (refunds, etc.)' },
  { name: 'BILLING_OVERVIEW_VIEW', description: 'View billing overview and analytics' },
  { name: 'FEEDBACK_READ', platformOnly: true, description: 'View user feedback' },
  { name: 'FEEDBACK_MANAGE', platformOnly: true, description: 'Manage feedback (update status, delete)' },
  { name: 'FEEDBACK_EXPORT', platformOnly: true, description: 'Export feedback data' },
  { name: 'FEEDBACK_STATS_VIEW', platformOnly: true, description: 'View feedback statistics' },
  { name: 'PAST_QUESTIONS_REVIEW', platformOnly: true, description: 'Review and moderate submitted past questions' },
  { name: 'AGENT_MANAGE', description: 'Manage agents' },
  { name: 'AGENT_APPROVE', description: 'Approve agent applications' },
  { name: 'AGENT_VIEW', description: 'View agent details' },
  { name: 'MANAGE_SUBJECTS', description: 'Manage subjects in Crosscheck' },
  { name: 'SYSTEM_ADMIN', platformOnly: true, description: 'Full access to all system features and settings (reserved for System Administrator role)' },
  { name: 'OWNER', description: 'Full access to all features and settings within their organization (reserved for Owner role)' },
  { name: 'COURSE_CREATE', description: 'Create courses' },
  { name: 'COURSE_READ', description: 'Read courses' },
  { name: 'COURSE_UPDATE', description: 'Update courses' },
  { name: 'COURSE_DELETE', description: 'Delete courses' },
  { name: 'COURSE_PUBLISH', description: 'Publish courses' },
  { name: 'COURSE_UNPUBLISH', description: 'Unpublish courses' },
  { name: 'COURSE_MANAGE_INSTRUCTORS', description: 'Manage course instructors' },
  { name: 'COURSE_VIEW_STATISTICS', description: 'View course statistics' },
  { name: 'ACADEMIC_CREATE', description: 'Create academic records (sessions, terms, subjects, classes, students, scores, results)' },
  { name: 'ACADEMIC_READ', description: 'Read academic records' },
  { name: 'ACADEMIC_UPDATE', description: 'Update academic records' },
  { name: 'ACADEMIC_DELETE', description: 'Delete academic records' },
  { name: 'PROJECTHUB_READ', description: 'Read ProjectHub data (projects, requests, topics, disputes, verifications)' },
  { name: 'PROJECTHUB_MANAGE', description: 'Manage ProjectHub data (projects, requests, topics, disputes, verifications)' },
  { name: 'PROJECTHUB_VERIFY', description: 'Verify creators and projects in ProjectHub' },
  { name: 'PROJECTHUB_REVIEW', description: 'Review creator verification submissions in ProjectHub' },
  { name: 'ADMIN_PROJECTHUB_MANAGE_VERIFICATIONS', platformOnly: true, description: 'Manage creator verifications in ProjectHub' },
  { name: 'PROJECTHUB_MANAGE_VERIFICATIONS', platformOnly: true, description: 'Manage creator verifications in ProjectHub' },
  { name: 'PROJECTHUB_CREATE_PROJECTS', description: 'Create projects in ProjectHub' },
  { name: 'PROJECTHUB_UPDATE_PROJECTS', description: 'Update projects in ProjectHub' },
  { name: 'PROJECTHUB_PUBLISH_PROJECTS', description: 'Publish projects in ProjectHub' },
  { name: 'PROJECTHUB_UPDATE_PROJECTS', description: 'projecthu management' },
  { name: 'PROJECTHUB_PUBLISH_PROJECTS', description: 'projecthu management' },
  { name: 'PROJECTHUB_VIEW_OWN_PROJECTS', description: 'projecthu management' },
  { name: 'PROJECTHUB_CREATE_TOPICS', description: 'projecthu management' },
  { name: 'PROJECTHUB_UPDATE_BIDS', description: 'projecthu management' },
  { name: 'PROJECTHUB_WITHDRAW_BIDS', description: 'projecthu management' },
  { name: 'PROJECTHUB_MANAGE_DISPUTES', platformOnly: true, description: 'projecthu management' },
  { name: 'PROJECTHUB_MANAGE_DASHBOARDS', platformOnly: true, description: 'projecthu management' },
  { name: 'PROJECTHUB_MANAGE_SETTINGS', platformOnly: true, description: 'Manage ProjectHub platform settings (fees, revision limits, etc.)' },
];

// Derived from the authoritative permission catalogue.
export const PLATFORM_ONLY_PERMISSION_NAMES = new Set(
  SYSTEM_PERMISSIONS.filter((permission) => permission.platformOnly)
    .map((permission) => permission.name),
);

/**
 * DEFAULT_ROLE_PERMISSION_GRANTS
 *
 * This config is used ONLY when seeding default roles for a newly created
 * regular org (Owner, Admin, Member). It is NOT used for the System
 * Administrator role — that role is seeded directly in the platform setup
 * script (setup-platform.ts) which assigns all permissions from the DB.
 *
 * Keys must match the role names exactly as stored in the database.
 *
 * Owner        → all permissions (*)
 * Admin        → everything except MENU_SYSTEM_* (cannot create/manage
 *                global or system menus — only the platform admin can)
 * Member       → minimal: read + take exams
 *
 * DO NOT add a 'System Administrator' key here. That role belongs to the
 * system org only and is managed by setup-platform.ts.
 */
export const DEFAULT_ROLE_PERMISSION_GRANTS: Record<string, string[] | '*'> = {

  Owner: '*',

  Admin: [
    'ORG_UPDATE',
    'ROLE_READ', 'ROLE_CREATE', 'ROLE_UPDATE',
    'PERMISSION_READ', 'PERMISSION_CREATE', 'PERMISSION_UPDATE', 'PERMISSION_ASSIGN',
    'MEMBER_INVITE', 'MEMBER_MANAGE',
    'ANALYTICS_VIEW',
    'EXAM_READ', 'EXAM_CREATE', 'EXAM_UPDATE', 'EXAM_DELETE',
    'EXAM_PUBLISH', 'EXAM_UNPUBLISH',
    'EXAM_ASSIGN', 'EXAM_UNASSIGN',
    'EXAM_START', 'EXAM_GRADE', 'EXAM_REVIEW',
    'EXAM_EXPORT', 'EXAM_IMPORT', 'EXAM_DUPLICATE',
    'EXAM_ARCHIVE', 'EXAM_RESTORE', 'EXAM_VIEW',
    'QUESTION_READ', 'QUESTION_CREATE', 'QUESTION_UPDATE', 'QUESTION_DELETE',
    'ATTEMPT_CREATE', 'ATTEMPT_SUBMIT', 'ATTEMPT_COMPLETE', 'ATTEMPT_READ',
    'RESULT_READ',
    'MENU_READ',
    // Org admins can manage their org's existing menus but CANNOT create new ones
    // (only the platform System Administrator creates menus of any kind)
    'MENU_ORG_UPDATE',
    'MENU_ORG_DELETE',
    'MENU_MANAGE_VISIBILITY',
    'TRANSACTION_READ', 'TRANSACTION_EXPORT', 'TRANSACTION_STATS_VIEW',
    'BILLING_OVERVIEW_VIEW',
    'AGENT_MANAGE', 'AGENT_APPROVE', 'AGENT_VIEW',
    'MANAGE_SUBJECTS',
    'COURSE_CREATE', 'COURSE_READ', 'COURSE_UPDATE', 'COURSE_DELETE',
    'COURSE_PUBLISH', 'COURSE_UNPUBLISH', 'COURSE_MANAGE_INSTRUCTORS', 'COURSE_VIEW_STATISTICS',
    'ACADEMIC_CREATE', 'ACADEMIC_READ', 'ACADEMIC_UPDATE', 'ACADEMIC_DELETE',
    'PROJECTHUB_READ', 'PROJECTHUB_MANAGE', 'PROJECTHUB_VERIFY', 'PROJECTHUB_REVIEW', 'PROJECTHUB_MANAGE_VERIFICATIONS', 'PROJECTHUB_CREATE_PROJECTS', 'PROJECTHUB_UPDATE_PROJECTS', 'PROJECTHUB_PUBLISH_PROJECTS', 'PROJECTHUB_UPDATE_PROJECTS', 'PROJECTHUB_PUBLISH_PROJECTS', 'PROJECTHUB_VIEW_OWN_PROJECTS', 'PROJECTHUB_CREATE_TOPICS', 'PROJECTHUB_UPDATE_BIDS', 'PROJECTHUB_WITHDRAW_BIDS', 'PROJECTHUB_MANAGE_DISPUTES', 'PROJECTHUB_MANAGE_DASHBOARDS'
  ],

  Member: [
    'MENU_READ',
    'EXAM_READ', 'EXAM_START', 'EXAM_SUBMIT', 'EXAM_VIEW',
    'ATTEMPT_CREATE', 'ATTEMPT_SUBMIT', 'ATTEMPT_COMPLETE',
    'RESULT_READ',
    'COURSE_READ', 'COURSE_VIEW_STATISTICS',
    'ACADEMIC_READ',
  ],
};