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
    ],
    Member: ['EXAM_READ'],
};