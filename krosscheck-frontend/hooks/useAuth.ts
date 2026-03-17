// hooks/useAuth.ts
// Replace the old useAuth with this compatibility layer

import { useAuth as useRawAuth } from '@/contexts/AuthContext';
import { toLegacyMemberships, toLegacyUser, LegacyMembership } from '@/lib/utils/auth-transform';
import { useMemo } from 'react';

export function useAuth() {
  const auth = useRawAuth();
  
  // Transform memberships ONCE using useMemo
  const legacyMemberships = useMemo(() => 
    toLegacyMemberships(auth.memberships), 
    [auth.memberships]
  );

  // Transform user ONCE
  const legacyUser = useMemo(() => 
    toLegacyUser(auth.user, auth.memberships),
    [auth.user, auth.memberships]
  );

  // Find the active org in legacy format
  const legacyActiveOrg = useMemo(() => {
    if (!auth.org) return null;
    const membership = legacyMemberships.find(m => m.orgId === auth.org?.id);
    return membership ? {
      id: membership.orgId,
      name: membership.orgName,
    } : null;
  }, [auth.org, legacyMemberships]);

  return {
    // Keep all original data for new components
    raw: auth,
    
    // Legacy format for old components (THIS IS THE KEY)
    user: legacyUser,
    org: legacyActiveOrg,
    memberships: legacyMemberships,
    role: legacyActiveOrg ? legacyMemberships.find(m => m.orgId === legacyActiveOrg.id)?.role : null,
    
    // Pass through all methods unchanged
    isLoading: auth.isLoading,
    login: auth.login,
    signup: auth.signup,
    logout: auth.logout,
    switchOrg: auth.switchOrg,
    refreshProfile: auth.refreshProfile,
    refreshMenus: auth.refreshMenus,
    updateProfile: auth.updateProfile,
    updatePassword: auth.updatePassword,
    uploadAvatar: auth.uploadAvatar,
  };
}