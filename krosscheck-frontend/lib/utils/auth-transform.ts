// lib/utils/auth-transform.ts

/**
 * Transforms the new membership structure to maintain backward compatibility
 * This is the ONLY place where the transformation logic lives
 */

import { Membership, Role } from '@/types/auth';

export interface LegacyMembership {
  orgId: string;
  orgName: string;
  role: string;
  isDefault: boolean;
  status: string;
}

export function toLegacyMembership(membership: any): LegacyMembership {
  // Handle if it's already in legacy format
  if (membership.orgId && membership.orgName) {
    return membership as LegacyMembership;
  }

  // Transform from new format
  return {
    orgId: membership.org?.id || '',
    orgName: membership.org?.name || 'Unknown',
    role: membership.role?.name || 
          (typeof membership.role === 'string' ? membership.role : 'Member'),
    isDefault: membership.isDefault || false,
    status: membership.status || 'ACTIVE',
  };
}

export function toLegacyMemberships(memberships: any[]): LegacyMembership[] {
  return memberships.map(toLegacyMembership);
}

export function toLegacyUser(user: any, memberships: any[]): any {
  const legacyMemberships = toLegacyMemberships(memberships);
  const activeMembership = legacyMemberships[0]; // or find based on some logic

  return {
    ...user,
    // Add back the legacy fields for backward compatibility
    role: activeMembership?.role || 'Member',
    organization: activeMembership?.orgName || '',
  };
}