// lib/utils/permissions.ts

import { Role } from '@/types/auth';

/**
 * Check if user has a specific permission
 */
export const hasPermission = (role: Role | null, permissionName: string): boolean => {
  if (!role?.permissions) return false;
  
  return role.permissions.some((p: any) => 
    p.name === permissionName || 
    p.name === permissionName.toUpperCase() ||
    p.name === permissionName.toLowerCase()
  );
};

/**
 * Check if user has any of the specified permissions
 */
export const hasAnyPermission = (role: Role | null, permissionNames: string[]): boolean => {
  if (!role?.permissions) return false;
  
  return permissionNames.some(name => hasPermission(role, name));
};

/**
 * Check if user has all of the specified permissions
 */
export const hasAllPermissions = (role: Role | null, permissionNames: string[]): boolean => {
  if (!role?.permissions) return false;
  
  return permissionNames.every(name => hasPermission(role, name));
};

/**
 * Agent-specific permission checks
 */
export const canManageAgents = (role: Role | null): boolean => {
  return hasPermission(role, 'MANAGE_AGENTS');
};

export const canViewAgents = (role: Role | null): boolean => {
  return hasAnyPermission(role, ['MANAGE_AGENTS', 'VIEW_AGENTS']);
};

export const canApproveAgents = (role: Role | null): boolean => {
  return hasPermission(role, 'APPROVE_AGENTS');
};