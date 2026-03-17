'use client';

import React, { useState, useMemo } from 'react';
import {
  Clock, Play, Eye, BookOpen, Search,
  Lock, Target, X, BarChart3, Loader2
} from 'lucide-react';
import { SectorExam } from '@/types/sector-exam';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api/client';
import { useAuth } from '@/contexts/AuthContext';

interface ExamsListProps {
  exams: SectorExam[];
  onRemoveExam?: (sectorExamId: string) => void;
  canManage?: boolean;
  onStartExam?: (examId: string, attemptId?: string) => void;
  onPreviewExam?: (examId: string) => void;
  isSubscribed?: boolean;
  sectorId?: string;
  sectorOrgId?: string | null;
  sectorOwnerId?: string;
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h${m > 0 ? ` ${m}m` : ''}`;
  return `${m}m`;
}

// Difficulty color dot
const DIFFICULTY: Record<string, { dot: string; label: string }> = {
  beginner: { dot: '#10b981', label: 'Beginner' },
  intermediate: { dot: '#3b82f6', label: 'Intermediate' },
  advanced: { dot: '#8b5cf6', label: 'Advanced' },
  expert: { dot: '#ef4444', label: 'Expert' },
};

export function ExamsList({
  exams,
  onRemoveExam,
  canManage = false,
  onStartExam,
  onPreviewExam,
  isSubscribed,
  sectorId,
  sectorOrgId,
  sectorOwnerId,
}: ExamsListProps) {
  const [search, setSearch] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const router = useRouter();
  const { user, org, memberships } = useAuth();

  // Check if user is a system user (based on org.isSystem from the response)
  const isSystemUser = org?.isSystem === true;

  // Check if user is an admin (based on permissions)
  const hasAdminPermissions = (permissionName: string) => {
    // This would need the permissions array from context
    // You might need to add permissions to your AuthContext
    return false; // Placeholder
  };

  // Get user's role for the current organization
  const getUserRoleForOrg = (orgId?: string | null) => {
    if (!orgId || !memberships?.length) return null;

    const membership = memberships.find(m => m.org.id === orgId);
    return membership?.role || null;
  };

  // Check if user can start exams
  const canStartExam = (exam: SectorExam['exam']) => {
    // If no exam data, cannot start
    if (!exam) return false;

    // 1. System users (based on org.isSystem) have full access
    if (isSystemUser) {
      console.log('✅ System user access granted');
      return true;
    }

    // 2. Check if user is the sector owner
    if (sectorOwnerId && user?.id === sectorOwnerId) {
      console.log('✅ Sector owner access granted');
      return true;
    }

    // 3. Check organization-based access
    if (sectorOrgId) {
      const userRole = getUserRoleForOrg(sectorOrgId);

      // If user has a role in this organization, they have access
      if (userRole) {
        console.log('✅ Organization member access granted');
        return true;
      }
    }

    // 4. For regular users, check subscription for premium exams
    if (exam.isPremium) {
      return isSubscribed === true;
    }

    // 5. Non-premium exams are accessible to all authenticated users
    return true;
  };

  /**
   * The function `handleGoToAttempt` in TypeScript React handles navigation to exam attempts, checking
   * user permissions and handling subscription issues.
   * @param {SectorExam} se - `se` is an object representing a SectorExam. It contains properties like
   * `exam`, `attemptId`, `examId`, and `id`. The function `handleGoToAttempt` is an asynchronous
   * function that handles the logic for navigating to an exam attempt based on the provided
   * `SectorExam`
   * @returns The function `handleGoToAttempt` returns either nothing (undefined) or it redirects the
   * user to different pages based on certain conditions.
   */
  // const handleGoToAttempt = async (se: SectorExam) => {
  //   if (!se.exam) return;

  //   // Check if user can start this exam
  //   if (!canStartExam(se.exam)) {
  //     // Redirect to subscription page with return URL
  //     const returnUrl = encodeURIComponent(`/dashboard/sectors/${sectorId}?tab=exams`);
  //     router.push(`/dashboard/subscription?returnUrl=${returnUrl}&sectorId=${sectorId}`);
  //     return;
  //   }

  //   if (se.attemptId) {
  //     router.push(`/dashboard/exams/${se.examId}/attempt/${se.attemptId}`);
  //     return;
  //   }

  //   setStartingId(se.id);
  //   try {
  //     const res = await apiClient.post(`/exams/${se.examId}/attempts`);
  //     router.push(`/dashboard/exams/${se.examId}/attempt/${res.data.id}`);
  //   } catch (err: any) {
  //     console.error('Failed to start attempt:', err);

  //     // Handle 403/401 errors - likely subscription issue
  //     if (err.response?.status === 403 || err.response?.status === 401) {
  //       const returnUrl = encodeURIComponent(`/dashboard/sectors/${sectorId}?tab=exams`);
  //       router.push(`/dashboard/subscription?returnUrl=${returnUrl}&sectorId=${sectorId}`);
  //     }
  //   } finally {
  //     setStartingId(null);
  //   }
  // };


  const handleGoToAttempt = async (se: SectorExam) => {
    if (!se.exam) return;

    console.log('🔍 handleGoToAttempt - se:', se);
    console.log('🔍 se.attemptId:', se.attemptId);
    console.log('🔍 se.examId:', se.examId);

    // Check if user can start this exam
    if (!canStartExam(se.exam)) {
      const returnUrl = encodeURIComponent(`/dashboard/sectors/${sectorId}?tab=exams`);
      router.push(`/dashboard/subscription?returnUrl=${returnUrl}&sectorId=${sectorId}`);
      return;
    }

    if (se.attemptId) {
      console.log('✅ Has attemptId, navigating to:', `/dashboard/exams/${se.examId}/attempt/${se.attemptId}`);
      router.push(`/dashboard/exams/${se.examId}/attempt/${se.attemptId}`);
      return;
    }

    console.log('🆕 No attemptId, starting new attempt');
    setStartingId(se.id);
    try {
      const res = await apiClient.post(`/exams/${se.examId}/attempts`);
      console.log('✅ New attempt created - full response:', res.data);

      // ✅ FIX: Extract attempt ID from the new response structure
      // The response now contains { attempt, exam, questions, meta }
      const attemptId = res.data.attempt?.id || res.data.id;

      if (!attemptId) {
        console.error('❌ No attempt ID found in response:', res.data);
        throw new Error('Could not get attempt ID from response');
      }

      console.log('🔄 Navigating to new attempt:', `/dashboard/exams/${se.examId}/attempt/${attemptId}`);
      router.push(`/dashboard/exams/${se.examId}/attempt/${attemptId}`);
    } catch (err: any) {
      console.error('❌ Failed to start attempt:', err);

      if (err.response?.status === 403 || err.response?.status === 401) {
        const returnUrl = encodeURIComponent(`/dashboard/sectors/${sectorId}?tab=exams`);
        router.push(`/dashboard/subscription?returnUrl=${returnUrl}&sectorId=${sectorId}`);
      }
    } finally {
      setStartingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(se =>
      se.exam?.title?.toLowerCase().includes(q) ||
      se.exam?.description?.toLowerCase().includes(q)
    );
  }, [exams, search]);

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
      `}</style>

      {/* Search bar */}
      <div className="px-4 py-3 border-b border-slate-100 bg-white">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search exams…"
            className="w-full h-9 pl-9 pr-8 bg-slate-50 border border-slate-200 text-[13px]
              text-slate-900 placeholder:text-slate-400 outline-none
              focus:bg-white focus:border-slate-400 transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {search && (
          <p className="text-[11px] text-slate-400 mt-1.5 px-0.5">
            {filtered.length} of {exams.length} exams
          </p>
        )}
      </div>

      {/* Empty states */}
      {exams.length === 0 && (
        <div className="flex flex-col items-center py-14 text-center">
          <BookOpen className="h-8 w-8 text-slate-200 mb-3" />
          <p className="text-sm font-medium text-slate-500">No exams yet</p>
          <p className="text-xs text-slate-400 mt-1">No exams have been added to this sector.</p>
        </div>
      )}

      {exams.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center py-12 text-center">
          <p className="text-sm text-slate-400">No results for "{search}"</p>
          <button onClick={() => setSearch('')} className="text-xs text-blue-600 hover:underline mt-2">Clear</button>
        </div>
      )}

      {/* Exam rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-50/60">
        {filtered.map(se => {
          const exam = se.exam;
          if (!exam) return null;

          const userCanStart = canStartExam(exam);
          const locked = exam.isPremium && !userCanStart;
          const qCount = exam.questionCount || exam.totalQuestions || 0;
          const diff = DIFFICULTY[exam.difficulty?.toLowerCase() || ''];
          const starting = startingId === se.id;

          // Determine access level for tooltip
          let accessMessage = '';
          if (!userCanStart) {
            if (exam.isPremium) {
              accessMessage = 'Premium exam - subscription required';
            } else {
              accessMessage = 'You do not have access to this exam';
            }
          } else if (isSystemUser) {
            accessMessage = 'System administrator - full access';
          } else if (sectorOwnerId && user?.id === sectorOwnerId) {
            accessMessage = 'You own this sector';
          } else if (sectorOrgId && getUserRoleForOrg(sectorOrgId)) {
            accessMessage = 'Organization member';
          }

          return (
            <div
              key={se.id}
              className={`
                group relative flex h-[84px] overflow-hidden bg-white
                border border-slate-100 shadow-sm
                transition-all duration-150
                ${locked ? 'opacity-75' : 'cursor-pointer hover:border-slate-300 hover:shadow-md'}
              `}
              title={accessMessage || undefined}
            >
              {/* LEFT: accent bar */}
              <div className={`flex-shrink-0 w-1 h-full
                ${locked ? 'bg-slate-200' : exam.isPremium ? 'bg-amber-400' : 'bg-blue-500'}`} />

              {/* CENTER: title + meta */}
              <div className="flex-1 flex flex-col justify-center px-3 py-2 min-w-0">
                <h3 className={`font-semibold text-[13px] leading-snug truncate
                  ${locked ? 'text-slate-400' : 'text-slate-900 group-hover:text-blue-700 transition-colors'}`}>
                  {exam.title}
                </h3>

                {/* Meta line */}
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {exam.duration > 0 && (
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-2.5 w-2.5" />
                      {formatDuration(exam.duration)}
                    </span>
                  )}
                  {qCount > 0 && (
                    <>
                      <span className="text-slate-200">·</span>
                      <span className="text-[11px] text-slate-400" style={{ fontFamily: 'DM Mono, monospace' }}>
                        {qCount}Q
                      </span>
                    </>
                  )}
                  {exam.passingScore && (
                    <>
                      <span className="text-slate-200">·</span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Target className="h-2.5 w-2.5" />
                        {exam.passingScore}%
                      </span>
                    </>
                  )}
                  {diff && (
                    <>
                      <span className="text-slate-200">·</span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: diff.dot }} />
                        {diff.label}
                      </span>
                    </>
                  )}
                </div>

                {/* Action row */}
                <div className="flex items-center gap-1.5 mt-2
                  sm:opacity-0 sm:group-hover:opacity-100 sm:-translate-y-0.5 sm:group-hover:translate-y-0
                  transition-all duration-150">
                  {locked ? (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5">
                      Subscribe to unlock
                    </span>
                  ) : (
                    <>
                      {!canManage && (
                        <button
                          onClick={e => { e.stopPropagation(); onPreviewExam?.(se.examId); }}
                          className="flex items-center gap-1 text-[11px] font-medium text-slate-500
                            bg-slate-100 hover:bg-slate-200 px-2 py-0.5 transition-colors">
                          <Eye className="h-3 w-3" /> Preview
                        </button>
                      )}
                      {canManage && (
                        <>
                          <button
                            onClick={e => { e.stopPropagation(); onStartExam?.(se.examId); }}
                            className="flex items-center gap-1 text-[11px] font-medium text-slate-500
                              bg-slate-100 hover:bg-slate-200 px-2 py-0.5 transition-colors">
                            <BarChart3 className="h-3 w-3" /> Attempts
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); onRemoveExam?.(se.id); }}
                            className="flex items-center gap-1 text-[11px] font-medium text-red-500
                              bg-red-50 hover:bg-red-100 px-2 py-0.5 transition-colors">
                            Remove
                          </button>
                        </>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); handleGoToAttempt(se); }}
                        disabled={starting}
                        className="flex items-center gap-1 text-[11px] font-semibold text-white
                          bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-2.5 py-0.5 transition-colors">
                        {starting
                          ? <Loader2 className="h-3 w-3 animate-spin" />
                          : <Play className="h-3 w-3 fill-white" />}
                        {starting ? 'Starting…' : 'Start'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* RIGHT edge accent */}
              <div className={`absolute right-0 top-0 bottom-0 w-0.5
                ${exam.isPremium ? 'bg-amber-400' : 'bg-blue-500'}
                opacity-0 group-hover:opacity-100 transition-opacity duration-150`}
              />
            </div>
          );
        })}
      </div>

      {/* Footer */}
      {filtered.length > 0 && (
        <div className="px-4 py-2.5 border-t border-slate-100 bg-white">
          <p className="text-[11px] text-slate-400 text-center">
            {filtered.length} exam{filtered.length !== 1 ? 's' : ''}
            {search ? ` matching "${search}"` : ''}
          </p>
        </div>
      )}
    </div>
  );
}