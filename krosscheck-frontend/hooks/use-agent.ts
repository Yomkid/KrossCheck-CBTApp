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
    if (!role?.permissions) return false;
    return role.permissions.some((p: any) => 
      p.name === 'MANAGE_AGENTS' || 
      p.name === 'manage_agents' ||
      p.name === 'AGENT_MANAGEMENT'
    );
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