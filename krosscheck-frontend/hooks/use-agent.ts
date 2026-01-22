// hooks/use-agent.ts (COMPLETE FIX - Handles all statuses properly)
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { agentService, AgentProfile } from '@/lib/services/agent.service';

/**
 * Hook to manage agent-related state and permissions
 * 
 * COMPLETE FLOW:
 * 1. Regular User → Can apply to be agent
 * 2. Applied (PENDING) → Sees "Application Pending" message
 * 3. Approved (APPROVED + ACTIVE) → Sees agent dashboard/operations
 * 4. Rejected (REJECTED) → Can apply again after 30 days
 * 5. Suspended (SUSPENDED) → Sees suspension notice
 * 6. Inactive Membership → Blocked from agent access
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
    // Default state - no access
    if (!user || !role || !org) {
      return {
        // Admin permissions
        canManageAgents: false,
        canViewAllAgents: false,
        isSystemAdmin: false,
        
        // Agent status
        isAgent: false,
        isApproved: false,
        isPending: false,
        isRejected: false,
        isSuspended: false,
        isCancelled: false,
        isInactive: false,
        
        // Agent permissions
        canApplyAsAgent: false,
        canPerformOperations: false,
        canReapply: false,
        
        // Data
        currentMembership: null,
      };
    }

    // Get current membership for the active org
    const currentMembership = memberships.find(m => m.orgId === org.id);
    
    console.log('🔍 [AGENT] Permission check:', {
      userName: user.name,
      roleName: role?.name,
      membershipStatus: currentMembership?.status,
      orgId: org.id,
      orgName: org.name,
      agentProfile: agentProfile ? {
        status: agentProfile.status,
        type: agentProfile.type,
      } : null,
    });

    // Check if user is system admin (can manage agents)
    const isSystemAdmin = 
      role?.name === 'System Administrator' ||
      currentMembership?.role?.name === 'System Administrator';

    // CRITICAL: Only system administrators can manage agents
    const canManageAgents = isSystemAdmin;

    // Check agent profile status
    const hasAgentProfile = !!agentProfile;
    const agentStatus = agentProfile?.status;
    
    const isPending = hasAgentProfile && agentStatus === 'PENDING';
    const isApproved = hasAgentProfile && agentStatus === 'APPROVED';
    const isRejected = hasAgentProfile && agentStatus === 'REJECTED';
    const isSuspended = hasAgentProfile && agentStatus === 'SUSPENDED';
    const isCancelled = hasAgentProfile && agentStatus === 'CANCELLED';

    // Check if membership is inactive
    const isInactive = currentMembership?.status === 'INACTIVE';

    // Determine if user can apply as agent
    // Requirements:
    // 1. Not a system admin
    // 2. No existing agent profile OR profile is rejected (and 30 days passed)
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

    // User is considered an "agent" if they have any agent profile
    const isAgent = hasAgentProfile;

    // Can perform agent operations ONLY if:
    // 1. Agent profile is APPROVED
    // 2. Membership status is ACTIVE (not INACTIVE or PENDING)
    // 3. Role is "Agent"
    const canPerformOperations = 
      isApproved && 
      !isInactive &&
      currentMembership?.status === 'ACTIVE' &&
      role?.name === 'Agent';

    console.log('🔍 [AGENT] Calculated permissions:', {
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
      roleName: role?.name,
      membershipStatus: currentMembership?.status,
    });

    return {
      // Admin permissions
      canManageAgents,
      canViewAllAgents: canManageAgents,
      isSystemAdmin,
      
      // Agent status
      isAgent,
      isApproved,
      isPending,
      isRejected,
      isSuspended,
      isCancelled,
      isInactive,
      
      // Agent permissions
      canApplyAsAgent,
      canPerformOperations,
      canReapply,
      
      // Data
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
    // All permissions and status
    ...permissions,
    
    // Data
    agentProfile,
    isLoading,
    
    // Actions
    refetch,
  };
}