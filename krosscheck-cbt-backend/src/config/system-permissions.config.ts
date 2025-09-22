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
    { name: 'MENU_SYSTEM_CREATE', description: 'Create system-level menus' },
    { name: 'MENU_SYSTEM_UPDATE', description: 'Update system menus' },
    { name: 'MENU_SYSTEM_DELETE', description: 'Delete system menus' },
    { name: 'MENU_ORG_CREATE', description: 'Create organization-specific menus' },
    { name: 'MENU_ORG_UPDATE', description: 'Update organization menus' },
    { name: 'MENU_ORG_DELETE', description: 'Delete organization menus' },
    { name: 'MENU_MANAGE_VISIBILITY', description: 'Toggle menu visibility' },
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
        'ATTEMPT_CREATE', 'ATTEMPT_SUBMIT', 'ATTEMPT_COMPLETE', 'ATTEMPT_READ', 'RESULT_READ', 'EXAM_ASSIGN', 'EXAM_UNASSIGN',
        'EXAM_START', 'EXAM_GRADE', 'EXAM_REVIEW', 'EXAM_EXPORT', 'EXAM_IMPORT', 'EXAM_DUPLICATE', 'EXAM_ARCHIVE', 'EXAM_RESTORE', 'EXAM_UNPUBLISH',
        'EXAM_VIEW',
        'MENU_READ',
        'MENU_ORG_CREATE',
        'MENU_ORG_UPDATE', 
        'MENU_ORG_DELETE',
        'MENU_MANAGE_VISIBILITY',
    ],
     // New role for system menu management
    'System Admin': [
        'MENU_READ',
        'MENU_SYSTEM_CREATE',
        'MENU_SYSTEM_UPDATE',
        'MENU_SYSTEM_DELETE',
        'MENU_MANAGE_VISIBILITY',
        // Plus other system-level permissions
    ],
    
    Member: ['EXAM_READ', 'EXAM_START', 'EXAM_SUBMIT', 'ATTEMPT_CREATE', 'ATTEMPT_SUBMIT', 'ATTEMPT_COMPLETE', 'RESULT_READ', 'MENU_READ'],
};