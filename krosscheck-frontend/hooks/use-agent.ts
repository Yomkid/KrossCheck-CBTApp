// lib/hooks/use-agent.ts
'use client';

import { useState, useEffect } from 'react';
import { agentService, AgentProfile, CommissionSummary } from '@/lib/services/agent.service';
import { useAuth } from '../contexts/AuthContext';

export function useAgent() {
  const { user, role } = useAuth();
  const [profile, setProfile] = useState<AgentProfile | null>(null);
  const [summary, setSummary] = useState<CommissionSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user has agent management permission
  const hasAgentManagementPermission = () => {
    // Method 1: Check role.permissions
    if (role?.permissions && Array.isArray(role.permissions)) {
      const hasPermission = role.permissions.some((p: any) => 
        p.name === 'AGENT_MANAGE' || 
        p.name === 'AGENT_APPROVE' ||
        p.name === 'AGENT_VIEW'
      );
      if (hasPermission) return true;
    }

    // Method 2: Check localStorage user_permissions (as a fallback)
    try {
      const storedPermissions = localStorage.getItem('user_permissions');
      if (storedPermissions) {
        const permissions = JSON.parse(storedPermissions);
        if (Array.isArray(permissions)) {
          return permissions.some((p: any) => 
            p.name === 'AGENT_MANAGE' || 
            p.name === 'AGENT_APPROVE' ||
            p.name === 'AGENT_VIEW'
          );
        }
      }
    } catch (err) {
      console.error('Failed to parse stored permissions:', err);
    }

    // Method 3: Check if user is a system admin (fallback)
    if (role?.name === 'SYSTEM_ADMIN' || role?.name === 'Super Admin') {
      return true;
    }

    return false;
  };

  const fetchProfile = async () => {
    if (!user) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const data = await agentService.getMyProfile();
      setProfile(data);
      
      // Fetch summary if agent is approved
      if (data?.status === 'APPROVED') {
        const summaryData = await agentService.getCommissionSummary();
        setSummary(summaryData);
      }
      
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch agent profile:', err);
      setError(err.message || 'Failed to load agent profile');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user?.id]);

  // Debug logging
  useEffect(() => {
    if (user) {
      console.log('🔍 [USE_AGENT] Current user:', user.email);
      console.log('🔍 [USE_AGENT] Current role:', role);
      console.log('🔍 [USE_AGENT] Role permissions:', role?.permissions);
      console.log('🔍 [USE_AGENT] Has agent management permission:', hasAgentManagementPermission());
      
      // Log stored permissions
      try {
        const storedPerms = localStorage.getItem('user_permissions');
        if (storedPerms) {
          const perms = JSON.parse(storedPerms);
          console.log('🔍 [USE_AGENT] Stored permissions:', perms);
          const agentPerms = perms.filter((p: any) => 
            p.name.includes('AGENT')
          );
          console.log('🔍 [USE_AGENT] Agent-related permissions:', agentPerms);
        }
      } catch (err) {
        console.error('Failed to log stored permissions:', err);
      }
    }
  }, [user, role]);

  return {
    profile,
    summary,
    isLoading,
    error,
    refetch: fetchProfile,
    isAgent: !!profile,
    isApproved: profile?.status === 'APPROVED',
    isPending: profile?.status === 'PENDING',
    isRejected: profile?.status === 'REJECTED',
    canManageAgents: hasAgentManagementPermission(),
  };
}