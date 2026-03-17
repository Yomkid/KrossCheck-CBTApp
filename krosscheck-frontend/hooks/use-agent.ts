// hooks/use-agent.ts (COMPLETE FIX)
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext'
import { agentService, AgentProfile } from '@/lib/services/agent.service';

/**
 * Hook to manage agent-related state and permissions
 * 
 * KEY FIX: Don't require role/org to check agent status.
 * User can apply as agent BEFORE having an agent role/membership.
 */
export function useAgent() {
  const { user, role, memberships, org } = useAuth();
  const [agentProfile, setAgentProfile] = useState<AgentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch agent profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const profile = await agentService.getMyProfile();
        setAgentProfile(profile);
        console.log('🎯 [AGENT] Profile loaded:', profile);
      } catch (error: any) {
        // 404 is normal - user hasn't applied yet
        if (error.response?.status !== 404) {
          console.error('Failed to fetch agent profile:', error);
        }
        setAgentProfile(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  // Calculate permissions and status
  const permissions = useMemo(() => {
    // If no user, return defaults
    if (!user) {
      return {
        canManageAgents: false,
        canViewAllAgents: false,
        isSystemAdmin: false,
        isAgent: false,
        isApproved: false,
        isPending: false,
        isRejected: false,
        isSuspended: false,
        isCancelled: false,
        isInactive: false,
        canApplyAsAgent: false,
        canPerformOperations: false,
        canReapply: false,
        currentMembership: null,
      };
    }

    // Get current membership for the active org (if exists)
    const currentMembership = org ? memberships.find(m => m.org.id === org.id) : null;
    // const currentMembership = org ? memberships.find(m => m.orgId === org.id) : null;
    
    // Check if user is system admin
    const isSystemAdmin = 
      role?.name === 'System Administrator' ||
      currentMembership?.role?.name === 'System Administrator';

    const canManageAgents = isSystemAdmin;

    // Check agent profile status
    const hasAgentProfile = !!agentProfile;
    const agentStatus = agentProfile?.status;
    
    const isPending = hasAgentProfile && agentStatus === 'PENDING';
    const isApproved = hasAgentProfile && agentStatus === 'APPROVED';
    const isRejected = hasAgentProfile && agentStatus === 'REJECTED';
    const isSuspended = hasAgentProfile && agentStatus === 'SUSPENDED';
    const isCancelled = hasAgentProfile && agentStatus === 'CANCELLED';

    // Check if membership is inactive (only if membership exists)
    const isInactive = currentMembership?.status === 'INACTIVE';

    // Determine if user can apply as agent
    let canApplyAsAgent = false;
    let canReapply = false;

    if (!isSystemAdmin) {
      if (!hasAgentProfile) {
        // No agent profile - can apply
        canApplyAsAgent = true;
      } else if (isRejected) {
        // Check if 30 days have passed since rejection
        if (agentProfile.rejectedAt) {
          const daysSinceRejection = Math.floor(
            (Date.now() - new Date(agentProfile.rejectedAt).getTime()) / (1000 * 60 * 60 * 24)
          );
          if (daysSinceRejection >= 30) {
            canReapply = true;
            canApplyAsAgent = true;
          }
        } else {
          // rejectedAt is null, allow reapply
          canReapply = true;
          canApplyAsAgent = true;
        }
      } else if (isCancelled) {
        // Cancelled application - can apply again
        canApplyAsAgent = true;
      }
    }

    // User is an "agent" if they have any agent profile
    const isAgent = hasAgentProfile;

    // Can perform agent operations ONLY if:
    // 1. Agent profile is APPROVED
    // 2. Has active membership with Agent role
    const canPerformOperations = 
      isApproved && 
      !isInactive &&
      currentMembership?.status === 'ACTIVE' &&
      role?.name === 'Agent';

    console.log('🔍 [AGENT] Calculated permissions:', {
      hasUser: !!user,
      hasRole: !!role,
      hasOrg: !!org,
      hasMembership: !!currentMembership,
      isSystemAdmin,
      canManageAgents,
      isAgent,
      isPending,
      isApproved,
      isRejected,
      isSuspended,
      isInactive,
      canApplyAsAgent,
      canReapply,
      canPerformOperations,
      agentStatus,
      membershipStatus: currentMembership?.status,
    });

    return {
      canManageAgents,
      canViewAllAgents: canManageAgents,
      isSystemAdmin,
      isAgent,
      isApproved,
      isPending,
      isRejected,
      isSuspended,
      isCancelled,
      isInactive,
      canApplyAsAgent,
      canPerformOperations,
      canReapply,
      currentMembership,
    };
  }, [user, role, org, memberships, agentProfile]);

  // Refetch function
  const refetch = async () => {
    try {
      const profile = await agentService.getMyProfile();
      setAgentProfile(profile);
      return profile;
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Failed to refetch agent profile:', error);
      }
      setAgentProfile(null);
      return null;
    }
  };

  return {
    ...permissions,
    agentProfile,
    isLoading,
    refetch,
  };
}