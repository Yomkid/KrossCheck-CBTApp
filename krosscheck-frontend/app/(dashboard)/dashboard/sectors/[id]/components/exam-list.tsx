'use client';

import React, { useState, useMemo } from 'react';
import {
  Clock, Play, Eye, BookOpen, Search, Users,
  Star, Lock, Globe, Target, Repeat, X, ChevronRight, BarChart3, Loader2
} from 'lucide-react';
import { SectorExam } from '@/types/sector-exam';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api/client';

interface ExamsListProps {
  exams: SectorExam[];
  onRemoveExam?: (sectorExamId: string) => void;
  canManage?: boolean;
  onStartExam?: (examId: string, attemptId?: string) => void;
  onPreviewExam?: (examId: string) => void;
  isSubscribed?: boolean;
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h${m > 0 ? ` ${m}m` : ''}`;
  return `${m}m`;
}

function DifficultyPip({ difficulty }: { difficulty?: string }) {
  const map: Record<string, { dot: string; label: string }> = {
    beginner:     { dot: 'bg-emerald-500', label: 'Beginner' },
    intermediate: { dot: 'bg-blue-500',    label: 'Intermediate' },
    advanced:     { dot: 'bg-purple-500',  label: 'Advanced' },
    expert:       { dot: 'bg-red-500',     label: 'Expert' },
  };
  const key = difficulty?.toLowerCase() || '';
  const config = map[key] || { dot: 'bg-slate-300', label: 'General' };
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />
      {config.label}
    </span>
  );
}

function MetaPill({ icon: Icon, label }: { icon: any; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
      <Icon className="h-3 w-3 flex-shrink-0" />
      {label}
    </span>
  );
}

export function ExamsList({
  exams,
  onRemoveExam,
  canManage = false,
  onStartExam,
  onPreviewExam,
  isSubscribed,
}: ExamsListProps) {
  const [search, setSearch] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const router = useRouter();

  // Creates attempt if needed, then navigates directly to the exam attempt page
  const handleGoToAttempt = async (se: SectorExam) => {
    if (!se.exam) return;
    const examId = se.examId;

    // If there's already an attemptId on the sectorExam, go straight there
    if (se.attemptId) {
      router.push(`/dashboard/exams/${examId}/attempt/${se.attemptId}`);
      return;
    }

    // Otherwise create a new attempt then redirect
    setStartingId(se.id);
    try {
      let attempt;
      try {
        const res = await apiClient.post(`/exams/${examId}/attempts`);
        attempt = res.data;
      } catch {
        // fallback to org route if public route fails — caller can pass orgId as needed
        const res = await apiClient.post(`/exams/${examId}/attempts`);
        attempt = res.data;
      }
      router.push(`/dashboard/exams/${examId}/attempt/${attempt.id}`);
    } catch (err) {
      console.error('Failed to start attempt:', err);
    } finally {
      setStartingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(se =>
      se.exam?.title?.toLowerCase().includes(q) ||
      se.exam?.description?.toLowerCase().includes(q) ||
      se.exam?.difficulty?.toLowerCase().includes(q)
    );
  }, [exams, search]);

  return (
    <div className="flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        .exam-row-btn { transition: background 0.1s; }
        .exam-row-btn:hover { background: #f8fafc; }
        .exam-row-btn:active { background: #f1f5f9; }
        .action-btn { transition: all 0.12s ease; }
        .action-btn:hover { transform: translateY(-1px); }
        .action-btn:active { transform: translateY(0); }
      `}</style>

      {/* ── Search header ── */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search exams…"
            className="w-full pl-9 pr-8 py-2.5 text-sm bg-slate-100 rounded-xl border-0 outline-none
              focus:bg-white focus:ring-2 focus:ring-blue-500/30 focus:shadow-sm
              transition-all duration-150 placeholder:text-slate-400 text-slate-900"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Result count */}
        <div className="flex items-center justify-between mt-2 px-0.5">
          <p className="text-xs text-slate-400">
            {search
              ? `${filtered.length} of ${exams.length} exams`
              : `${exams.length} exam${exams.length !== 1 ? 's' : ''}`}
          </p>
          {search && filtered.length === 0 && (
            <button onClick={() => setSearch('')} className="text-xs text-blue-600 hover:underline">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Empty: no exams at all ── */}
      {exams.length === 0 && (
        <div className="flex flex-col items-center py-16 px-6 text-center">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
            <BookOpen className="h-6 w-6 text-slate-400" />
          </div>
          <p className="font-semibold text-slate-700 text-sm">No exams available</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            No exams have been added to this sector yet.
          </p>
        </div>
      )}

      {/* ── Empty: no search results ── */}
      {exams.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center py-12 px-6 text-center">
          <Search className="h-8 w-8 text-slate-300 mb-3" />
          <p className="font-medium text-slate-600 text-sm">No matches found</p>
          <p className="text-xs text-slate-400 mt-1">Try a different keyword</p>
        </div>
      )}

      {/* ── Exam rows ── */}
      <div className="divide-y divide-slate-100">
        {filtered.map((se, idx) => {
          const exam = se.exam;
          if (!exam) return null;

          const locked = exam.isPremium && !isSubscribed;
          const qCount = exam.questionCount || exam.totalQuestions || 0;

          return (
            <div key={se.id} className="exam-row-btn group">
              <div className="flex items-start gap-3 px-4 py-3.5">

                {/* ── Icon ── */}
                <div className={`flex-shrink-0 mt-0.5 w-10 h-10 rounded-xl flex items-center justify-center
                  ${locked ? 'bg-slate-100' : 'bg-blue-50'}`}>
                  {locked
                    ? <Lock className="h-4.5 w-4.5 text-slate-400" />
                    : <BookOpen className="h-4.5 w-4.5 text-blue-500" />}
                </div>

                {/* ── Content ── */}
                <div className="flex-1 min-w-0">

                  {/* Title row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className={`font-semibold text-sm leading-snug line-clamp-1
                        ${locked ? 'text-slate-400' : 'text-slate-900'}`}>
                        {exam.title}
                      </span>
                      {exam.isPremium && (
                        <span className="flex-shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold
                          px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          Pro
                        </span>
                      )}
                    </div>

                    {/* Time / attempt count */}
                    <div className="flex-shrink-0 text-right">
                      {exam.attemptCount !== undefined && exam.attemptCount > 0 && (
                        <span className="flex items-center gap-1 text-xs text-slate-400 justify-end">
                          <Users className="h-3 w-3" />
                          {exam.attemptCount}
                        </span>
                      )}
                      {exam.publishedAt && (
                        <span className="text-xs text-slate-400 block">
                          {new Date(exam.publishedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {exam.description && (
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1 leading-relaxed">
                      {exam.description.replace(/<[^>]*>/g, '')}
                    </p>
                  )}

                  {/* Meta pills */}
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    {exam.duration > 0 && <MetaPill icon={Clock} label={formatDuration(exam.duration)} />}
                    {qCount > 0 && (
                      <span className="text-xs text-slate-400" style={{ fontFamily: 'DM Mono, monospace' }}>
                        {qCount}Q
                      </span>
                    )}
                    {exam.passingScore && <MetaPill icon={Target} label={`${exam.passingScore}% pass`} />}
                    {exam.maxAttempts && <MetaPill icon={Repeat} label={`${exam.maxAttempts}×`} />}
                    <DifficultyPip difficulty={exam.difficulty} />
                    <MetaPill icon={exam.isPublic ? Globe : Lock} label={exam.isPublic ? 'Public' : 'Private'} />
                  </div>

                  {/* Completion bar */}
                  {typeof exam.completionRate === 'number' && exam.completionRate > 0 && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                          style={{ width: `${exam.completionRate}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400 flex-shrink-0" style={{ fontFamily: 'DM Mono, monospace' }}>
                        {exam.completionRate}%
                      </span>
                    </div>
                  )}

                  {/* Action buttons — always visible on mobile, visible on hover desktop */}
                  <div className="flex items-center gap-2 mt-3
                    sm:opacity-0 sm:group-hover:opacity-100 sm:translate-y-1 sm:group-hover:translate-y-0
                    transition-all duration-150">
                    {!locked && (
                      <button
                        onClick={e => { e.stopPropagation(); onPreviewExam?.(se.examId); }}
                        className="action-btn inline-flex items-center gap-1.5 text-xs font-medium
                          text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    )}

                    {canManage && (
                      <button
                        onClick={e => { e.stopPropagation(); }}
                        className="action-btn inline-flex items-center gap-1.5 text-xs font-medium
                          text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Analytics
                      </button>
                    )}

                    {canManage && (
                      <button
                        onClick={e => { e.stopPropagation(); onRemoveExam?.(se.id); }}
                        className="action-btn inline-flex items-center gap-1.5 text-xs font-medium
                          text-red-500 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg"
                      >
                        Remove
                      </button>
                    )}

                    <div className="flex-1" />

                    {locked ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold
                        text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                        <Lock className="h-3.5 w-3.5" />
                        Subscribe to unlock
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        {/* "Attempts" — goes to the attempts list page (old start behavior) */}
                        <button
                          onClick={e => { e.stopPropagation(); onStartExam?.(se.examId); }}
                          className="action-btn inline-flex items-center gap-1.5 text-xs font-medium
                            text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          Attempts
                        </button>

                        {/* "Start" — goes directly to attempt page */}
                        <button
                          onClick={e => { e.stopPropagation(); handleGoToAttempt(se); }}
                          disabled={startingId === se.id}
                          className="action-btn inline-flex items-center gap-1.5 text-xs font-semibold
                            text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60
                            px-3.5 py-1.5 rounded-lg shadow-sm"
                        >
                          {startingId === se.id
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <Play className="h-3.5 w-3.5 fill-white" />}
                          {startingId === se.id ? 'Starting…' : 'Start'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Footer count ── */}
      {filtered.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/60">
          <p className="text-xs text-slate-400 text-center">
            Showing {filtered.length} exam{filtered.length !== 1 ? 's' : ''}
            {search ? ` matching "${search}"` : ''}
          </p>
        </div>
      )}
    </div>
  );
}