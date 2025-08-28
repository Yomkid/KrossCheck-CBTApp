// src/config/system-permissions.config.ts
export const SYSTEM_PERMISSIONS: { name: string; description?: string }[] = [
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
    { name: 'EXAM_READ', description: 'Read exams' },
    { name: 'EXAM_CREATE', description: 'Create exams' },
    { name: 'EXAM_UPDATE', description: 'Update exams' },
    { name: 'EXAM_DELETE', description: 'Delete exams' },
    { name: 'EXAM_PUBLISH', description: 'Publish exams' },
    { name: 'QUESTION_READ', description: 'Read Questions' },
    { name: 'QUESTION_CREATE', description: 'Create Questions' },
    { name: 'QUESTION_UPDATE', description: 'Update Questions' },
    { name: 'QUESTION_DELETE', description: 'Delete Questions' },
    { name: 'ATTEMPT_CREATE', description: 'Create Attempts' },
    { name: 'ATTEMPT_SUBMIT', description: 'Submit Attempts' },
    { name: 'ATTEMPT_READ', description: 'List Attempts' },
    { name: 'ATTEMPT_COMPLETE', description: 'Complete Attempts' },
    { name: 'RESULT_READ', description: 'Read Results' },
];

/**
 * Which system permissions each default role should get.
 * Owner gets all (*). Admin gets almost all. Member gets none by default.
 */
export const DEFAULT_ROLE_PERMISSION_GRANTS: Record<string, string[] | '*'> = {
    Owner: '*',  // Changed from ['*'] to '*'
    Admin: [
        'ORG_UPDATE',
        'ROLE_READ', 'ROLE_CREATE', 'ROLE_UPDATE',
        'PERMISSION_READ', 'PERMISSION_CREATE', 'PERMISSION_UPDATE', 'PERMISSION_ASSIGN',
        'MEMBER_INVITE', 'MEMBER_MANAGE', 'EXAM_READ', 'EXAM_CREATE', 'EXAM_UPDATE', 'EXAM_DELETE', 'EXAM_PUBLISH',
        'QUESTION_READ', 'QUESTION_CREATE', 'QUESTION_UPDATE', 'QUESTION_DELETE',
        'ATTEMPT_CREATE', 'ATTEMPT_SUBMIT', 'ATTEMPT_COMPLETE', 'ATTEMPT_READ', 'RESULT_READ',
    ],
    Member: ['EXAM_READ'],
};