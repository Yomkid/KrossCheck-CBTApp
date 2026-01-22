// hooks/use-agent.ts (FIXED VERSION)
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { agentService, AgentProfile } from '@/lib/services/agent.service';

/**
 * Hook to manage agent-related state and permissions
 * 
 * Permission Logic:
 * - canManageAgents: System admins, agent admins, or users with 'manage_agents' permission
 * - canApplyAsAgent: Regular users who are NOT admins and haven't applied yet
 * - isAgent: User has an agent profile (pending, approved, or rejected)
 * - isApproved: Agent profile status is APPROVED
 */
export function useAgent() {
  const { user, currentMembership, isSystemAdmin } = useAuth();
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
      } catch (error) {
        console.error('Failed to fetch agent profile:', error);
        setAgentProfile(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  // Calculate permissions based on membership and role
  const permissions = useMemo(() => {
    // Default permissions - no access
    if (!user || !currentMembership) {
      return {
        canManageAgents: false,
        canViewAllAgents: false,
        canApplyAsAgent: false,
        isAgentAdmin: false,
      };
    }

    // Check if user has permission in their current membership
    const hasPermission = (permission: string): boolean => {
      return currentMembership.permissions?.includes(permission) || false;
    };

    // Check role-based permissions
    const role = currentMembership.role;
    const isAgentAdminRole = role === 'AGENT_ADMIN';
    
    // System admins and agent admins can manage agents
    const canManageAgents = 
      isSystemAdmin || 
      isAgentAdminRole || 
      hasPermission('manage_agents') ||
      hasPermission('manage_agent_applications');

    // Only regular users (non-admins) who haven't applied can apply to be agents
    // System admins and agent admins should NOT see "Become an Agent"
    const canApplyAsAgent = 
      !isSystemAdmin && 
      !isAgentAdminRole && 
      !canManageAgents &&
      !agentProfile; // Haven't applied yet

    return {
      canManageAgents,
      canViewAllAgents: canManageAgents, // Same as manage for now
      canApplyAsAgent,
      isAgentAdmin: isAgentAdminRole,
    };
  }, [user, currentMembership, isSystemAdmin, agentProfile]);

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