// hooks/use-agent.ts (FINAL WORKING VERSION)
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { agentService, AgentProfile } from '@/lib/services/agent.service';

/**
 * Hook to manage agent-related state and permissions
 * 
 * CRITICAL RULES:
 * 1. System Administrator (role.name = "System Administrator") → Can manage ALL agents
 * 2. Agent (role.name = "Agent") → Regular user who applied, CANNOT manage agents
 * 3. Regular User (other roles) → Can apply to become an agent
 * 
 * DO NOT confuse:
 * - "Agent" role = A regular user who applied and was approved
 * - "System Administrator" role = Platform admin who manages agents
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
      } catch (error) {
        console.error('Failed to fetch agent profile:', error);
        setAgentProfile(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  // Calculate permissions based on your auth system
  const permissions = useMemo(() => {
    // Default permissions - no access
    if (!user || !role || !org) {
      return {
        canManageAgents: false,
        canViewAllAgents: false,
        canApplyAsAgent: false,
        isSystemAdmin: false,
        currentMembership: null,
      };
    }

    // Get current membership for the active org
    const currentMembership = memberships.find(m => m.orgId === org.id);
    
    console.log('🔍 [AGENT] Permission check:', {
      userName: user.name,
      roleName: role?.name,
      orgId: org.id,
      orgName: org.name,
      currentMembershipRole: currentMembership?.role?.name,
      agentProfile: agentProfile ? {
        status: agentProfile.status,
        type: agentProfile.type,
      } : null,
    });

    // STRICT CHECK: Only "System Administrator" role can manage agents
    // Check both the main role and the membership role
    const isSystemAdmin = 
      role?.name === 'System Administrator' ||
      currentMembership?.role?.name === 'System Administrator';

    // CRITICAL: canManageAgents is ONLY for System Administrators
    // "Agent" role should NOT be able to manage agents
    const canManageAgents = isSystemAdmin;

    // Regular users (non-system-admins) who haven't applied can apply to be agents
    // System admins should NOT be able to apply
    const canApplyAsAgent = 
      !isSystemAdmin && 
      !agentProfile; // Haven't applied yet

    console.log('🔍 [AGENT] Calculated permissions:', {
      isSystemAdmin,
      canManageAgents,
      canApplyAsAgent,
      roleName: role?.name,
      isAgentRole: role?.name === 'Agent',
      hasAgentProfile: !!agentProfile,
    });

    return {
      canManageAgents,
      canViewAllAgents: canManageAgents,
      canApplyAsAgent,
      isSystemAdmin,
      currentMembership,
    };
  }, [user, role, org, memberships, agentProfile]);

  // Calculate agent status
  const agentStatus = useMemo(() => {
    if (!agentProfile) {
      return {
        isAgent: false,
        isApproved: false,
        isPending: false,
        isRejected: false,
        isSuspended: false,
        canPerformOperations: false,
      };
    }

    const status = agentProfile.status;

    return {
      isAgent: true,
      isApproved: status === 'APPROVED',
      isPending: status === 'PENDING',
      isRejected: status === 'REJECTED',
      isSuspended: status === 'SUSPENDED',
      canPerformOperations: status === 'APPROVED',
    };
  }, [agentProfile]);

  // Refetch function
  const refetch = async () => {
    try {
      const profile = await agentService.getMyProfile();
      setAgentProfile(profile);
      return profile;
    } catch (error) {
      console.error('Failed to refetch agent profile:', error);
      setAgentProfile(null);
      return null;
    }
  };

  return {
    // Permissions
    ...permissions,
    
    // Agent status
    ...agentStatus,
    
    // Data
    agentProfile,
    isLoading,
    
    // Actions
    refetch,
  };
}