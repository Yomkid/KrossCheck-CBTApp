'use client';

import React, { useState, useMemo } from 'react';
import {
  Clock, Play, Eye, BookOpen, Search,
  Lock, Target, X, BarChart3, Loader2, Star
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

// Difficulty color dot
const DIFFICULTY: Record<string, { dot: string; label: string }> = {
  beginner:     { dot: '#10b981', label: 'Beginner'     },
  intermediate: { dot: '#3b82f6', label: 'Intermediate' },
  advanced:     { dot: '#8b5cf6', label: 'Advanced'     },
  expert:       { dot: '#ef4444', label: 'Expert'       },
};

export function ExamsList({
  exams,
  onRemoveExam,
  canManage = false,
  onStartExam,
  onPreviewExam,
  isSubscribed,
}: ExamsListProps) {
  const [search,     setSearch]     = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const router = useRouter();

  const handleGoToAttempt = async (se: SectorExam) => {
    if (!se.exam) return;
    if (se.attemptId) {
      router.push(`/dashboard/exams/${se.examId}/attempt/${se.attemptId}`);
      return;
    }
    setStartingId(se.id);
    try {
      const res = await apiClient.post(`/exams/${se.examId}/attempts`);
      router.push(`/dashboard/exams/${se.examId}/attempt/${res.data.id}`);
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
      se.exam?.description?.toLowerCase().includes(q)
    );
  }, [exams, search]);

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
      `}</style>

      {/* ── Search bar ── */}
      <div className="px-4 py-3 border-b border-slate-100">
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

      {/* ── Empty states ── */}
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

      {/* ── Exam rows — match SectorCard style ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-slate-100
        sm:gap-px sm:bg-slate-100">
        {filtered.map(se => {
          const exam = se.exam;
          if (!exam) return null;

          const locked   = exam.isPremium && !isSubscribed;
          const qCount   = exam.questionCount || exam.totalQuestions || 0;
          const diff     = DIFFICULTY[exam.difficulty?.toLowerCase() || ''];
          const starting = startingId === se.id;

          return (
            <div
              key={se.id}
              className={`
                group relative flex h-[88px] overflow-hidden bg-white
                border border-slate-200 sm:border-0
                transition-all duration-150
                ${locked ? 'opacity-80' : 'cursor-pointer hover:bg-slate-50'}
              `}
            >
              {/* LEFT: colored block with icon — same square size as SectorCard image */}
              <div
                className={`relative flex-shrink-0 w-[88px] h-full flex items-center justify-center
                  ${locked
                    ? 'bg-slate-100'
                    : exam.isPremium
                      ? 'bg-amber-50'
                      : 'bg-blue-50'}`}
              >
                {locked
                  ? <Lock className="h-5 w-5 text-slate-400" />
                  : <BookOpen className={`h-5 w-5 ${exam.isPremium ? 'text-amber-500' : 'text-blue-500'}`} />}

                {/* Premium crown — top right of the icon block */}
                {exam.isPremium && (
                  <div className="absolute top-0 right-0 w-5 h-5 bg-amber-400 flex items-center justify-center">
                    <Star className="h-2.5 w-2.5 text-white fill-white" />
                  </div>
                )}
              </div>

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

                {/* Action row — visible on hover (desktop) or always (mobile) */}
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

              {/* RIGHT edge accent — premium=amber, normal=blue */}
              <div className={`absolute right-0 top-0 bottom-0 w-0.5
                ${exam.isPremium ? 'bg-amber-400' : 'bg-blue-500'}
                opacity-0 group-hover:opacity-100 transition-opacity duration-150`}
              />
            </div>
          );
        })}
      </div>

      {/* ── Footer ── */}
      {filtered.length > 0 && (
        <div className="px-4 py-2.5 border-t border-slate-100">
          <p className="text-[11px] text-slate-400 text-center">
            {filtered.length} exam{filtered.length !== 1 ? 's' : ''}
            {search ? ` matching "${search}"` : ''}
          </p>
        </div>
      )}
    </div>
  );
}