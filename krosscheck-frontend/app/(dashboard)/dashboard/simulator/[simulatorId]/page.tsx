// app/dashboard/simulator/[simulatorId]/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ChevronLeft, ChevronRight, Send, Loader2,
  AlertTriangle, Lightbulb, Clock, CheckCircle,
  XCircle, ArrowLeft, Award, FileText, Play
} from 'lucide-react';
import { ExamTimer } from '@/components/simulator/ExamTimer';
import { SimulatorQuestion } from '@/components/simulator/SimulatorQuestion';
import { SimulatorQuestionsResponse, SimulatorSession } from '@/types/simulator';
import { cn } from '@/lib/utils';

// ── Question nav grid ────────────────────────────────────────
function QuestionNavigation({
  questions, currentIndex, onNavigate, practiceMode, isPaused
}: {
  questions: any[]; currentIndex: number; onNavigate: (i: number) => void;
  practiceMode: boolean; isPaused: boolean;
}) {
  const status = (q: any, i: number) => {
    if (i === currentIndex) return 'current';
    if (q.isAnswered)       return 'answered';
    if (q.isFlagged)        return 'flagged';
    return 'unanswered';
  };

  const color: Record<string, string> = {
    current:   'bg-slate-900 text-white border-slate-900',
    answered:  'bg-emerald-100 text-emerald-800 border-emerald-300',
    flagged:   'bg-amber-100 text-amber-800 border-amber-300',
    unanswered:'bg-white text-slate-600 border-slate-200 hover:border-slate-400',
  };

  const answered  = questions.filter(q => q.isAnswered).length;
  const unanswered = questions.length - answered;
  const flagged   = questions.filter(q => q.isFlagged).length;

  return (
    <div className="bg-white border border-slate-200 shadow-sm overflow-hidden"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>

      {/* Stats bar */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
        {[
          { label: 'Answered', value: answered,   color: 'text-emerald-600' },
          { label: 'Remaining',value: unanswered, color: 'text-slate-500'   },
          { label: 'Flagged',  value: flagged,    color: 'text-amber-600'   },
        ].map(({ label, value, color: c }) => (
          <div key={label} className="py-2 text-center">
            <p className={`text-base font-bold font-mono ${c}`}>{value}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="p-3 grid grid-cols-5 gap-1.5">
        {questions.map((q, i) => {
          const s = status(q, i);
          return (
            <button
              key={q.id}
              onClick={() => !isPaused && onNavigate(i)}
              disabled={isPaused}
              className={`
                relative h-8 w-full border text-[12px] font-semibold font-mono
                transition-all disabled:opacity-40 disabled:cursor-not-allowed
                ${color[s]}
              `}
            >
              {i + 1}
              {q.isFlagged && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-400 rounded-full" />
              )}
              {practiceMode && q.isAnswered && (
                <span className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full
                  ${q.isCorrect ? 'bg-emerald-500' : 'bg-red-500'}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-3 px-3 py-2 border-t border-slate-100 bg-slate-50">
        {[
          { bg: 'bg-slate-900',      label: 'Current'  },
          { bg: 'bg-emerald-100 border border-emerald-300', label: 'Answered'  },
          { bg: 'bg-white border border-slate-200',         label: 'Unanswered'},
          { bg: 'bg-amber-100 border border-amber-300',     label: 'Flagged'   },
        ].map(({ bg, label }) => (
          <div key={label} className="flex items-center gap-1">
            <div className={`w-3 h-3 flex-shrink-0 ${bg}`} />
            <span className="text-[10px] text-slate-500">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────
export default function SimulatorAttemptPage() {
  const params      = useParams();
  const router      = useRouter();
  const simulatorId = params.simulatorId as string;
  const { toast }   = useToast();

  const [session,              setSession]              = useState<SimulatorSession | null>(null);
  const [questionsData,        setQuestionsData]        = useState<SimulatorQuestionsResponse | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading,              setLoading]              = useState(true);
  const [submitting,           setSubmitting]           = useState(false);
  const [showSubmitDialog,     setShowSubmitDialog]     = useState(false);
  const [practiceMode,         setPracticeMode]         = useState(false);
  const [isPaused,             setIsPaused]             = useState(false);

  useEffect(() => { loadSimulatorData(); }, [simulatorId]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft')  navigateToQuestion(currentQuestionIndex - 1);
      if (e.key === 'ArrowRight') navigateToQuestion(currentQuestionIndex + 1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentQuestionIndex, questionsData]);

  const loadSimulatorData = async () => {
    try {
      setLoading(true);
      const [sessionData, questionsResponse] = await Promise.all([
        simulatorService.getSession(simulatorId),
        simulatorService.getQuestions(simulatorId),
      ]);
      setSession(sessionData);
      setQuestionsData(questionsResponse);
      setPracticeMode(sessionData.metadata?.practiceMode || false);
      setIsPaused(sessionData.status === 'PAUSED');

      if (sessionData.status === 'COMPLETED') {
        router.push(`/dashboard/simulator/${simulatorId}/results`);
        return;
      }
    } catch (err: any) {
      toast({
        title: 'Error loading simulator',
        description: err.response?.data?.message || 'Failed to load',
        variant: 'destructive',
      });
      router.push('/dashboard/simulator');
    } finally {
      setLoading(false);
    }
  };

  // Silent answer save — no toast
  const handleAnswerChange = useCallback(async (questionId: string, answerId: string) => {
    if (!questionsData) return;
    setQuestionsData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map(q =>
          q.id === questionId ? { ...q, isAnswered: true } : q
        ),
      };
    });
  }, [questionsData]);

  const handlePause = async () => {
    try {
      await simulatorService.pause(simulatorId, 'User requested pause');
      setIsPaused(true);
    } catch (err: any) {
      toast({ title: 'Failed to pause', description: err.response?.data?.message, variant: 'destructive' });
    }
  };

  const handleResume = async () => {
    try {
      await simulatorService.resume(simulatorId);
      setIsPaused(false);
    } catch (err: any) {
      toast({ title: 'Failed to resume', description: err.response?.data?.message, variant: 'destructive' });
    }
  };

  const handleTimeUp = async () => {
    try {
      await simulatorService.submit(simulatorId);
      router.push(`/dashboard/simulator/${simulatorId}/results`);
    } catch {}
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const result = await simulatorService.submit(simulatorId);
      toast({
        title: result.passed ? 'Passed! ✓' : 'Submitted',
        description: `Score: ${result.score.toFixed(1)}%`,
        className: result.passed ? 'bg-green-50 text-green-800 border-green-200' : undefined,
      });
      router.push(`/dashboard/simulator/${simulatorId}/results`);
    } catch (err: any) {
      toast({ title: 'Error', description: err.response?.data?.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
      setShowSubmitDialog(false);
    }
  };

  const navigateToQuestion = (index: number) => {
    const max = questionsData?.questions.length ?? 0;
    if (index >= 0 && index < max) {
      setCurrentQuestionIndex(index);
      document.getElementById('question-area')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTogglePracticeMode = async () => {
    try {
      const next = !practiceMode;
      await simulatorService.togglePracticeMode(simulatorId, next);
      setPracticeMode(next);
      if (next) {
        const updated = await simulatorService.getQuestions(simulatorId);
        setQuestionsData(updated);
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.response?.data?.message, variant: 'destructive' });
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
    </div>
  );

  if (!session || !questionsData) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-500">Simulator not found.</p>
    </div>
  );

  const currentQuestion = questionsData.questions[currentQuestionIndex];
  const answered        = questionsData.questions.filter(q => q.isAnswered).length;
  const total           = questionsData.totalQuestions;
  const progressPct     = Math.round((answered / total) * 100);

  // FIX: duration comes from backend in SECONDS — convert to display minutes
  const durationSeconds = session.duration ?? 0;
  const durationDisplay = durationSeconds > 0 ? `${Math.round(durationSeconds / 60)} min` : null;

  return (
    <div className="min-h-screen bg-[#f8f8f7]"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Sticky header ──────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="flex items-center gap-3 px-4 h-12">

          {/* Exit */}
          <button onClick={() => router.push('/dashboard/simulator')}
            className="flex-shrink-0 flex items-center gap-1 text-[12px] text-slate-500
              hover:text-slate-900 transition-colors">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Exit</span>
          </button>

          {/* Divider */}
          <div className="h-5 w-px bg-slate-200 flex-shrink-0" />

          {/* Sector name */}
          <p className="font-semibold text-[14px] text-slate-900 whitespace-nowrap flex-shrink-0">
            {session.sector.name}
          </p>

          {/* Meta — questions count and duration */}
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {total}Q
            </span>
            <span className="text-slate-200">·</span>
            <span className="flex items-center gap-1">
              <Award className="h-3 w-3" />
              {questionsData.totalPoints} pts
            </span>
            {durationDisplay && (
              <>
                <span className="text-slate-200">·</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {durationDisplay}
                </span>
              </>
            )}
          </div>

          <div className="flex-1" />

          {/* Practice mode toggle */}
          <button
            onClick={handleTogglePracticeMode}
            disabled={isPaused}
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold
              border transition-colors disabled:opacity-40
              ${practiceMode
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-slate-200 text-slate-500 hover:border-slate-400'}`}>
            <Lightbulb className="h-3 w-3" />
            Practice {practiceMode ? 'On' : 'Off'}
          </button>

          {/* Timer */}
          {durationSeconds > 0 && (
            <ExamTimer
              duration={durationSeconds}
              startedAt={new Date(session.startedAt)}
              totalPausedTime={session.totalPausedTime}
              isPaused={isPaused}
              onTimeUp={handleTimeUp}
              onPause={handlePause}
              onResume={handleResume}
              canPause
              compact
            />
          )}

          {/* Submit */}
          <button
            onClick={() => setShowSubmitDialog(true)}
            disabled={submitting || isPaused}
            className="flex items-center gap-1.5 h-8 px-3 bg-emerald-600 hover:bg-emerald-700
              text-white text-[12px] font-bold transition-colors
              disabled:opacity-40 disabled:cursor-not-allowed">
            {submitting
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            <span>Submit</span>
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 bg-slate-100">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Paused banner */}
      {isPaused && (
        <div className="sticky top-12 z-40 flex items-center justify-between
          px-4 py-2 bg-amber-50 border-b border-amber-200">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            Simulator paused — progress saved
          </div>
          <button onClick={handleResume}
            className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700
              hover:text-amber-900 transition-colors">
            <Play className="h-3 w-3" /> Resume
          </button>
        </div>
      )}

      {/* ── Body ─────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

        {/* Question */}
        <div className="lg:col-span-2 space-y-3" id="question-area">
          {currentQuestion && (
            <SimulatorQuestion
              simulatorId={simulatorId}
              question={currentQuestion}
              questionNumber={currentQuestionIndex + 1}
              practiceMode={practiceMode}
              isPaused={isPaused}
              onAnswerChange={handleAnswerChange}
            />
          )}

          {/* Prev / Next */}
          <div className="flex items-center justify-between bg-white border border-slate-200 px-4 py-2.5">
            <button
              onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
              disabled={currentQuestionIndex === 0 || isPaused}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-600
                hover:text-slate-900 disabled:opacity-30 transition-colors">
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>

            <span className="text-[11px] text-slate-400 hidden sm:block">
              ← → to navigate
            </span>

            <button
              onClick={() => navigateToQuestion(currentQuestionIndex + 1)}
              disabled={currentQuestionIndex === total - 1 || isPaused}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-600
                hover:text-slate-900 disabled:opacity-30 transition-colors">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right panel */}
        <div className="lg:col-span-1 space-y-3 lg:sticky lg:top-16">
          {/* Progress card */}
          <div className="bg-white border border-slate-200 shadow-sm px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-slate-500">
                Question <span className="font-bold text-slate-900 font-mono">{currentQuestionIndex + 1}</span> of{" "}
                <span className="font-bold text-slate-900 font-mono">{total}</span>
              </span>
              <span className="font-bold text-slate-700 font-mono">{progressPct}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Question nav */}
          <QuestionNavigation
            questions={questionsData.questions}
            currentIndex={currentQuestionIndex}
            onNavigate={navigateToQuestion}
            practiceMode={practiceMode}
            isPaused={isPaused}
          />

          {/* Mobile practice toggle */}
          <button
            onClick={handleTogglePracticeMode}
            disabled={isPaused}
            className={`lg:hidden w-full flex items-center justify-center gap-2 h-9
              text-[12px] font-semibold border transition-colors disabled:opacity-40
              ${practiceMode
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-slate-200 text-slate-500'}`}>
            <Lightbulb className="h-3.5 w-3.5" />
            Practice Mode: {practiceMode ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Submit dialog */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Simulator?</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 my-2">
            <div className="text-center bg-emerald-50 border border-emerald-200 py-4">
              <p className="text-2xl font-bold text-emerald-700 font-mono">{answered}</p>
              <p className="text-[11px] text-emerald-600 uppercase tracking-wide mt-1">Answered</p>
            </div>
            <div className="text-center bg-amber-50 border border-amber-200 py-4">
              <p className="text-2xl font-bold text-amber-700 font-mono">{total - answered}</p>
              <p className="text-[11px] text-amber-600 uppercase tracking-wide mt-1">Unanswered</p>
            </div>
          </div>

          {questionsData.flaggedCount > 0 && (
            <div className="text-center bg-blue-50 border border-blue-200 py-3">
              <p className="text-lg font-bold text-blue-700 font-mono">{questionsData.flaggedCount}</p>
              <p className="text-[11px] text-blue-600 uppercase tracking-wide mt-1">Flagged</p>
            </div>
          )}

          <div className="flex gap-2 justify-end mt-2">
            <button onClick={() => setShowSubmitDialog(false)}
              className="px-4 py-2 text-[13px] font-semibold border border-slate-200
                text-slate-600 hover:border-slate-400 transition-colors">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={submitting}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700
                text-white text-[13px] font-bold transition-colors disabled:opacity-50">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm & Submit
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}