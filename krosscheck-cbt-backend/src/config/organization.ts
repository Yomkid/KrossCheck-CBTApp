// src/config/organization.ts

/**
 * Default roles that every organization will have on creation.
 * These are system roles and should not be deleted by normal users.
 */
// 1️⃣ Define the allowed default role shape
export interface DefaultOrgRole {
    name: string;
    description?: string;
    isSystem?: boolean;
}

// 2️⃣ Define the default roles (type-checked)
export const DEFAULT_ORG_ROLES: DefaultOrgRole[] = [
    {
        name: 'Owner',
        description: 'Full access to organization settings and members',
        isSystem: true,
    },
    {
        name: 'Admin',
        description: 'Manage members, roles, and settings',
        isSystem: true,
    },
    {
        name: 'Member',
        description: 'Standard organization member',
        isSystem: true,
    },
];
