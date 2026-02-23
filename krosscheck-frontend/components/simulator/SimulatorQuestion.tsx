// components/simulator/SimulatorQuestion.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { simulatorService } from '@/lib/services/simulator.service';
import { SimulatorQuestion as SimulatorQuestionType } from '@/types/simulator';
import { Flag, Check, X, Lightbulb, Loader2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';

interface SimulatorQuestionProps {
  simulatorId: string;
  question: SimulatorQuestionType;
  questionNumber: number;
  practiceMode: boolean;
  isPaused: boolean;
  onAnswerChange: (questionId: string, answerId: string) => void;
}

// ── Local answer cache ────────────────────────────────────────
const cacheKey = (simId: string, qId: string) => `sim-${simId}-${qId}`;
const getCache  = (simId: string, qId: string) => {
  try { return JSON.parse(localStorage.getItem(cacheKey(simId, qId)) || 'null'); } catch { return null; }
};
const setCache  = (simId: string, qId: string, val: any) => {
  try { localStorage.setItem(cacheKey(simId, qId), JSON.stringify(val)); } catch {}
};

export function SimulatorQuestion({
  simulatorId, question, questionNumber, practiceMode, isPaused, onAnswerChange,
}: SimulatorQuestionProps) {
  const { toast }                         = useToast();
  const [selectedAnswer, setSelectedAnswer] = useState<any>(null);
  const [saving,          setSaving]         = useState(false);
  const [saved,           setSaved]          = useState(false);   // silent tick
  const [feedback,        setFeedback]       = useState<any>(null);
  const [isFlagged,       setIsFlagged]      = useState(question.isFlagged);
  const [flagging,        setFlagging]       = useState(false);
  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  // Reset when question changes
  useEffect(() => {
    setFeedback(null);
    setSaved(false);
    setIsFlagged(question.isFlagged);

    const cached = getCache(simulatorId, question.id);
    if (cached) {
      setSelectedAnswer(cached);
      setSaved(true);
    } else if (question.isAnswered) {
      setSelectedAnswer({ selectedOptions: ['__answered__'] });
      setSaved(true);
    } else {
      setSelectedAnswer(null);
    }

    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [simulatorId, question.id]);

  // ── Silent auto-save ─────────────────────────────────────────
  const scheduleAutoSave = (answer: any) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => doSave(answer), 400);
  };

  const doSave = async (answer: any) => {
    if (isPaused || saving || !answer) return;
    try {
      setSaving(true);
      setCache(simulatorId, question.id, answer);
      const result = await simulatorService.submitAnswer(simulatorId, {
        questionId: question.id,
        response: answer,
      });

      // Notify parent (updates nav grid)
      const primary = answer.selectedOptions?.[0] || 'text_answer';
      onAnswerChange(question.id, primary);

      // Practice mode feedback — no toast, just inline
      if (practiceMode && result.feedback) {
        setFeedback({ isCorrect: result.isCorrect, ...result.feedback });
      }

      setSaved(true);
    } catch {
      // Silent fail — we already cached locally
    } finally {
      setSaving(false);
    }
  };

  // ── Answer selection ─────────────────────────────────────────
  const handleSelect = (value: string) => {
    if (isPaused || saving) return;
    setFeedback(null);
    setSaved(false);

    let next: any;
    if (question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') {
      next = { selectedOptions: [value] };
    } else if (question.type === 'MULTIPLE_SELECT') {
      const cur = selectedAnswer?.selectedOptions || [];
      const upd = cur.includes(value) ? cur.filter((v: string) => v !== value) : [...cur, value];
      next = { selectedOptions: upd };
    } else {
      next = { text: value };
    }

    setSelectedAnswer(next);
    scheduleAutoSave(next);
  };

  // ── Flag ─────────────────────────────────────────────────────
  const handleToggleFlag = async () => {
    try {
      setFlagging(true);
      await simulatorService.flagQuestion(simulatorId, { questionId: question.id, isFlagged: !isFlagged });
      setIsFlagged(f => !f);
    } catch (err: any) {
      toast({ title: 'Error', description: 'Failed to flag question', variant: 'destructive' });
    } finally {
      setFlagging(false);
    }
  };

  // ── Option rendering ─────────────────────────────────────────
  const buildOptions = () => {
    if (!question.options) return [];
    if (Array.isArray(question.options)) return question.options;
    return Object.entries(question.options as Record<string, any>).map(([k, v]) => ({ id: k, text: v }));
  };

  const options = buildOptions();
  const isMultiSelect = question.type === 'MULTIPLE_SELECT';

  const optionState = (optId: string) => {
    const isSelected = isMultiSelect
      ? (selectedAnswer?.selectedOptions || []).includes(optId)
      : selectedAnswer?.selectedOptions?.[0] === optId;
    const isCorrect  = practiceMode && feedback?.correctAnswer?.includes(optId);
    const isWrong    = practiceMode && isSelected && feedback && !feedback.correctAnswer?.includes(optId);
    return { isSelected, isCorrect, isWrong };
  };

  const difficultyColor = {
    EASY:   'text-emerald-600 bg-emerald-50 border-emerald-200',
    MEDIUM: 'text-amber-600 bg-amber-50 border-amber-200',
    HARD:   'text-red-600 bg-red-50 border-red-200',
  }[question.difficulty] ?? 'text-slate-500 bg-slate-50 border-slate-200';

  const isText = question.type === 'SHORT_ANSWER' || question.type === 'ESSAY';

  return (
    <div className="bg-white border border-slate-200 shadow-sm overflow-hidden"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Question header ── */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-slate-100 bg-slate-50/60">
        {/* Q number */}
        <span className="flex-shrink-0 w-7 h-7 flex items-center justify-center
          bg-slate-900 text-white text-[11px] font-bold font-mono">
          {questionNumber}
        </span>

        {/* Meta pills */}
        <span className={`text-[11px] font-semibold border px-2 py-0.5 ${difficultyColor}`}>
          {question.difficulty}
        </span>
        <span className="text-[11px] text-slate-400 border border-slate-200 bg-white px-2 py-0.5">
          {question.type?.replace(/_/g, ' ')}
        </span>
        <span className="text-[11px] text-slate-400 font-mono">{question.points}pt</span>

        <div className="flex-1" />

        {/* Source exam */}
        <span className="text-[11px] text-slate-400 truncate hidden sm:block max-w-[160px]">
          {question.sourceExam?.title}
        </span>

        {/* Flagged dot */}
        {isFlagged && (
          <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
        )}

        {/* Saving indicator — tiny, no toast */}
        {saving && <Loader2 className="h-3 w-3 animate-spin text-slate-400 flex-shrink-0" />}
        {saved && !saving && (
          <Check className="h-3 w-3 text-emerald-500 flex-shrink-0" />
        )}
      </div>

      {/* ── Question body ── */}
      <div className="px-4 pt-4 pb-2">
        {/* Practice mode badge */}
        {practiceMode && (
          <div className="flex items-center gap-1.5 text-[11px] text-blue-600 mb-3">
            <Lightbulb className="h-3.5 w-3.5" />
            <span className="font-semibold">Practice mode — instant feedback</span>
          </div>
        )}

        {/* Question text */}
        <p className="text-[15px] font-medium text-slate-900 leading-relaxed mb-4">
          {question.text}
        </p>

        {/* Media */}
        {question.media?.url && (
          <div className="mb-4 border border-slate-200 overflow-hidden">
            <img src={question.media.url} alt="Question media" className="max-w-full h-auto" />
            {question.media.caption && (
              <p className="px-3 py-2 text-[11px] text-slate-500 bg-slate-50 border-t border-slate-200">
                {question.media.caption}
              </p>
            )}
          </div>
        )}

        {/* Instruction */}
        <p className="text-[11px] text-slate-400 mb-3 uppercase tracking-wide font-semibold">
          {question.type === 'MULTIPLE_CHOICE' && 'Select one answer'}
          {question.type === 'MULTIPLE_SELECT'  && 'Select all that apply'}
          {question.type === 'TRUE_FALSE'        && 'Select True or False'}
          {isText                                && 'Write your answer'}
        </p>

        {/* ── Options ── */}
        {!isText && options.length > 0 && (
          <div className="space-y-2">
            {options.map((opt: any, i: number) => {
              const optId = opt.id ?? opt.key ?? `opt-${i}`;
              const optText = opt.text ?? opt.value ?? String(opt);
              const { isSelected, isCorrect, isWrong } = optionState(optId);

              return (
                <button
                  key={optId}
                  onClick={() => handleSelect(optId)}
                  disabled={isPaused || saving}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 text-left border transition-all duration-150',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    isCorrect ? 'bg-emerald-50 border-emerald-400'
                    : isWrong  ? 'bg-red-50 border-red-400'
                    : isSelected ? 'bg-blue-50 border-blue-400'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                  )}
                >
                  {/* Letter */}
                  <span className={cn(
                    'flex-shrink-0 w-6 h-6 flex items-center justify-center text-[11px] font-bold',
                    isCorrect  ? 'bg-emerald-500 text-white'
                    : isWrong   ? 'bg-red-500 text-white'
                    : isSelected ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                  )}>
                    {isMultiSelect
                      ? (isSelected ? <Check className="h-3 w-3" /> : null) || String.fromCharCode(65 + i)
                      : String.fromCharCode(65 + i)}
                  </span>

                  {/* Text */}
                  <span className={cn(
                    'flex-1 text-[13px] font-medium',
                    isCorrect ? 'text-emerald-800' : isWrong ? 'text-red-800' : 'text-slate-800'
                  )}>
                    {optText}
                  </span>

                  {/* Feedback icon */}
                  {isCorrect && <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />}
                  {isWrong   && <X    className="h-4 w-4 text-red-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Text input ── */}
        {isText && (
          <textarea
            value={selectedAnswer?.text || ''}
            onChange={e => handleSelect(e.target.value)}
            placeholder="Type your answer here…"
            disabled={isPaused || saving}
            rows={question.type === 'ESSAY' ? 6 : 3}
            className="w-full border border-slate-200 p-3 text-[13px] text-slate-900
              placeholder:text-slate-400 outline-none resize-y
              focus:border-slate-400 transition-colors disabled:opacity-50"
          />
        )}

        {/* ── Practice mode feedback (inline, no toast) ── */}
        {practiceMode && feedback && (
          <div className={cn(
            'mt-3 px-4 py-3 border-l-4 space-y-1',
            feedback.isCorrect
              ? 'bg-emerald-50 border-emerald-500'
              : 'bg-red-50 border-red-500'
          )}>
            <p className={cn(
              'text-[13px] font-bold',
              feedback.isCorrect ? 'text-emerald-800' : 'text-red-800'
            )}>
              {feedback.isCorrect ? '✓ Correct' : '✗ Incorrect'}
            </p>
            {feedback.explanation && (
              <p className="text-[12px] text-slate-700 leading-relaxed">{feedback.explanation}</p>
            )}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-t border-slate-100">
        <button
          onClick={handleToggleFlag}
          disabled={flagging || isPaused}
          className={cn(
            'flex items-center gap-1.5 text-[11px] font-semibold transition-colors disabled:opacity-40',
            isFlagged
              ? 'text-amber-600 hover:text-amber-800'
              : 'text-slate-400 hover:text-slate-700'
          )}>
          <Flag className={cn('h-3.5 w-3.5', isFlagged && 'fill-amber-500 text-amber-500')} />
          {flagging ? <Loader2 className="h-3 w-3 animate-spin" /> : isFlagged ? 'Flagged' : 'Flag'}
        </button>
      </div>
    </div>
  );
}