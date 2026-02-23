'use client';

// components/simulator/ConfigurationPanel.tsx

import { useState, useEffect } from 'react';
import {
  Play, Lightbulb, Target, Zap,
  TrendingUp, Brain, ChevronDown, ChevronUp,
  Minus, Plus, Info, Loader2, Check
} from 'lucide-react';
import { SectorExam } from '@/types/simulator';

/* ─── Types ─────────────────────────────────────────────────── */
interface ConfigurationPanelProps {
  totalQuestions: number;
  onTotalQuestionsChange: (value: number) => void;
  duration: number;
  onDurationChange: (value: number) => void;
  timed: boolean;
  onTimedChange: (value: boolean) => void;
  practiceMode: boolean;
  onPracticeModeChange: (value: boolean) => void;
  difficultyMode: string;
  onDifficultyModeChange: (value: string) => void;
  distribution?: Record<string, number>;
  onDistributionChange?: (dist: Record<string, number>) => void;
  difficultyDistribution?: { easy: number; medium: number; hard: number };
  onDifficultyDistributionChange?: (d: { easy: number; medium: number; hard: number }) => void;
  selectedExams?: SectorExam[];
  selectedExamsCount: number;
  sectorName: string;
  onStart: () => void;
  starting: boolean;
  canStart: boolean;
}

/* ─── Constants ─────────────────────────────────────────────── */
const DIFFICULTY_OPTIONS = [
  { value: 'BALANCED',        label: 'Balanced',      desc: '40% Easy · 40% Medium · 20% Hard', icon: TrendingUp },
  { value: 'REALISTIC',       label: 'Realistic',     desc: '30% Easy · 50% Medium · 20% Hard', icon: Target     },
  { value: 'EASY_PRACTICE',   label: 'Easy Practice', desc: '70% Easy · 25% Medium · 5% Hard',  icon: Lightbulb  },
  { value: 'CHALLENGING',     label: 'Challenging',   desc: '20% Easy · 40% Medium · 40% Hard', icon: Zap        },
  { value: 'ALL_DIFFICULTIES',label: 'All Equal',     desc: '~33% each',                        icon: Brain      },
  { value: 'CUSTOM',          label: 'Custom %',      desc: 'Set your own percentages',          icon: Target     },
];

/* ─── Primitives ─────────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 rounded-full transition-colors
        ${checked ? 'bg-slate-900' : 'bg-slate-200'}`}
    >
      <span className={`inline-block h-4 w-4 mt-0.5 rounded-full bg-white shadow transition-transform
        ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}

function NativeSlider({ min, max, step, value, onChange }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={e => onChange(Math.min(max, Math.max(min, parseInt(e.target.value, 10))))}
      className="w-full h-1.5 appearance-none rounded-full bg-slate-200 accent-slate-900 cursor-pointer"
    />
  );
}

function Stepper({ value, onChange, min, max }: {
  value: number; onChange: (v: number) => void; min: number; max: number;
}) {
  return (
    <div className="flex items-center border border-slate-200 bg-white flex-shrink-0">
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="w-7 h-7 flex items-center justify-center text-slate-500 hover:bg-slate-50
          disabled:opacity-30 border-r border-slate-200 transition-colors"
      >
        <Minus className="h-3 w-3" />
      </button>
      <span className="w-10 text-center text-[13px] font-bold text-slate-900 font-mono select-none">
        {value}
      </span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="w-7 h-7 flex items-center justify-center text-slate-500 hover:bg-slate-50
          disabled:opacity-30 border-l border-slate-200 transition-colors"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

function Section({ title, children, open, onToggle }: {
  title: string; children: React.ReactNode; open: boolean; onToggle: () => void;
}) {
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button onClick={onToggle}
        className="flex items-center justify-between w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
      </button>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────────── */
export function ConfigurationPanel({
  totalQuestions,
  onTotalQuestionsChange,
  duration,
  onDurationChange,
  timed,
  onTimedChange,
  practiceMode,
  onPracticeModeChange,
  difficultyMode,
  onDifficultyModeChange,
  distribution,
  onDistributionChange,
  difficultyDistribution = { easy: 40, medium: 40, hard: 20 },
  onDifficultyDistributionChange,
  selectedExams = [],
  selectedExamsCount,
  sectorName,
  onStart,
  starting,
  canStart,
}: ConfigurationPanelProps) {

  // Section open/close state
  const [sections, setSections] = useState({
    questions: true,
    perExam: true,
    timer: true,
    mode: false,
    difficulty: false,
  });
  const toggle = (k: keyof typeof sections) => setSections(s => ({ ...s, [k]: !s[k] }));

  // ── Per-exam distribution ─────────────────────────────────────
  // examDist: examId → question count (always active when exams selected)
  const [examDist, setExamDist] = useState<Record<string, number>>({});
  const [usePerExamDist, setUsePerExamDist] = useState(false);

  // When exams change, reset distribution evenly
  useEffect(() => {
    if (selectedExams.length === 0) { setExamDist({}); return; }
    const base  = Math.floor(totalQuestions / selectedExams.length);
    const extra = totalQuestions - base * selectedExams.length;
    const next: Record<string, number> = {};
    selectedExams.forEach((e, i) => { next[e.id] = base + (i === 0 ? extra : 0); });
    setExamDist(next);
  }, [selectedExams.map(e => e.id).join(',')]);  // only on exam list change, not totalQ

  const examDistTotal = Object.values(examDist).reduce((a, b) => a + b, 0);

  // When per-exam dist is on, totalQuestions = examDistTotal
  const effectiveTotalQ = usePerExamDist ? examDistTotal : totalQuestions;

  // Notify parent of distribution
  useEffect(() => {
    if (!onDistributionChange) return;
    if (usePerExamDist && selectedExams.length > 0) {
      onDistributionChange(examDist);
    } else {
      onDistributionChange({});  // empty = backend uses auto-distribution
    }
  }, [usePerExamDist, examDist]);

  const updateExamQ = (examId: string, val: number) => {
    const next = { ...examDist, [examId]: Math.max(0, val) };
    setExamDist(next);
  };

  // ── Custom difficulty % ───────────────────────────────────────
  const customDiffTotal = difficultyDistribution.easy + difficultyDistribution.medium + difficultyDistribution.hard;
  const customDiffValid = Math.round(customDiffTotal) === 100;
  const updateDiff = (k: 'easy' | 'medium' | 'hard', v: number) =>
    onDifficultyDistributionChange?.({ ...difficultyDistribution, [k]: v });

  // ── Validation ───────────────────────────────────────────────
  const perExamValid = !usePerExamDist || (examDistTotal > 0 && selectedExams.every(e => (examDist[e.id] ?? 0) >= 0));
  const diffValid    = difficultyMode !== 'CUSTOM' || customDiffValid;
  const canSubmit    = canStart && perExamValid && diffValid && !starting;

  const recommendedDuration = Math.ceil(effectiveTotalQ * 1.5);
  const diffLabel = DIFFICULTY_OPTIONS.find(o => o.value === difficultyMode)?.label ?? difficultyMode;

  return (
    <div className="bg-white border border-slate-200 shadow-sm overflow-hidden"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:14px; height:14px; border-radius:50%; background:#0f172a; cursor:pointer; }
        input[type=range]::-moz-range-thumb { width:14px; height:14px; border-radius:50%; background:#0f172a; border:0; cursor:pointer; }
      `}</style>

      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-900">
        <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">Simulator Config</p>
        <h2 className="text-sm font-semibold text-white mt-0.5 truncate">{sectorName}</h2>
      </div>

      {/* ── SECTION 1: Total questions (only when NOT using per-exam dist) */}
      {!usePerExamDist && (
        <Section title="Questions" open={sections.questions} onToggle={() => toggle('questions')}>
          {/* Quick presets */}
          <div className="flex gap-1.5">
            {[20, 40, 60, 100].map(n => (
              <button key={n} onClick={() => onTotalQuestionsChange(n)}
                className={`flex-1 h-7 text-[12px] font-semibold border transition-colors
                  ${totalQuestions === n
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>
                {n}
              </button>
            ))}
          </div>
          {/* Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[12px] text-slate-500">Total questions</span>
              <span className="text-[13px] font-bold text-slate-900 font-mono">{totalQuestions}</span>
            </div>
            <NativeSlider min={10} max={200} step={5} value={totalQuestions} onChange={onTotalQuestionsChange} />
            <div className="flex justify-between text-[10px] text-slate-400"><span>10</span><span>200</span></div>
          </div>
        </Section>
      )}

      {/* ── SECTION 2: Per-exam question split ────────────────────── */}
      {selectedExams.length > 0 && (
        <Section title="Questions per exam" open={sections.perExam} onToggle={() => toggle('perExam')}>

          {/* Toggle */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-slate-800">Custom split</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {usePerExamDist
                  ? 'Set questions per exam. Total is the sum below.'
                  : `Auto-split ${totalQuestions}Q evenly (${Math.floor(totalQuestions / selectedExams.length)}–${Math.ceil(totalQuestions / selectedExams.length)} per exam)`}
              </p>
            </div>
            <Toggle checked={usePerExamDist} onChange={setUsePerExamDist} />
          </div>

          {/* Per-exam steppers */}
          {usePerExamDist && (
            <>
              <div className="space-y-2 mt-1">
                {selectedExams.map(exam => (
                  <div key={exam.id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold text-slate-800 truncate">{exam.title}</p>
                      {exam.totalQuestions && (
                        <p className="text-[10px] text-slate-400">{exam.totalQuestions} available</p>
                      )}
                    </div>
                    <Stepper
                      value={examDist[exam.id] ?? 0}
                      min={0}
                      max={exam.totalQuestions || 200}
                      onChange={v => updateExamQ(exam.id, v)}
                    />
                  </div>
                ))}
              </div>

              {/* Total row */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-1">
                <span className="text-[12px] text-slate-500 font-semibold">Total</span>
                <span className={`text-[13px] font-bold font-mono ${examDistTotal > 0 ? 'text-slate-900' : 'text-slate-300'}`}>
                  {examDistTotal}Q
                </span>
              </div>
              {examDistTotal === 0 && (
                <p className="text-[11px] text-amber-600 flex items-center gap-1 -mt-1">
                  <Info className="h-3 w-3" /> Set at least 1 question per exam
                </p>
              )}
            </>
          )}
        </Section>
      )}

      {/* ── SECTION 3: Timer ────────────────────────────────────── */}
      <Section title="Timer" open={sections.timer} onToggle={() => toggle('timer')}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-slate-800">Timed mode</p>
            <p className="text-[11px] text-slate-400">{timed ? `${duration} min` : 'No time limit'}</p>
          </div>
          <Toggle checked={timed} onChange={onTimedChange} />
        </div>

        {timed && (
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="flex justify-between items-center">
              <span className="text-[12px] text-slate-500">Duration</span>
              <span className="text-[13px] font-bold text-slate-900 font-mono">{duration} min</span>
            </div>
            <NativeSlider min={5} max={180} step={5} value={duration} onChange={onDurationChange} />
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">5 min</span>
              <button onClick={() => onDurationChange(recommendedDuration)}
                className="text-blue-600 hover:underline font-semibold">
                Recommended: {recommendedDuration} min
              </button>
              <span className="text-slate-400">180 min</span>
            </div>
          </div>
        )}
      </Section>

      {/* ── SECTION 4: Mode ─────────────────────────────────────── */}
      <Section title="Mode" open={sections.mode} onToggle={() => toggle('mode')}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-slate-800">Practice mode</p>
            <p className="text-[11px] text-slate-400">See correct answer after each question</p>
          </div>
          <Toggle checked={practiceMode} onChange={onPracticeModeChange} />
        </div>
      </Section>

      {/* ── SECTION 5: Difficulty ────────────────────────────────── */}
      <Section title="Difficulty" open={sections.difficulty} onToggle={() => toggle('difficulty')}>
        <div className="space-y-1">
          {DIFFICULTY_OPTIONS.map(({ value, label, desc, icon: Icon }) => {
            const active = difficultyMode === value;
            return (
              <button key={value} onClick={() => onDifficultyModeChange(value)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-left border transition-all
                  ${active
                    ? 'border-slate-900 bg-slate-900'
                    : 'border-slate-100 bg-slate-50 hover:border-slate-300'}`}>
                <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-[12px] font-semibold ${active ? 'text-white' : 'text-slate-800'}`}>{label}</p>
                  <p className={`text-[10px] ${active ? 'text-white/50' : 'text-slate-400'}`}>{desc}</p>
                </div>
                {active && <Check className="h-3 w-3 text-white flex-shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Custom % sliders */}
        {difficultyMode === 'CUSTOM' && (
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            {(['easy', 'medium', 'hard'] as const).map(k => (
              <div key={k} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[11px] text-slate-500 capitalize">{k}</span>
                  <span className="text-[11px] font-bold font-mono text-slate-800">{difficultyDistribution[k]}%</span>
                </div>
                <NativeSlider min={0} max={100} step={5}
                  value={difficultyDistribution[k]}
                  onChange={v => updateDiff(k, v)} />
              </div>
            ))}
            <div className={`flex justify-between text-[11px] font-bold pt-1 border-t border-slate-100
              ${customDiffValid ? 'text-emerald-600' : 'text-red-500'}`}>
              <span>Total</span>
              <span className="font-mono">{customDiffTotal}%{customDiffValid ? ' ✓' : ' (must be 100%)'}</span>
            </div>
          </div>
        )}
      </Section>

      {/* ── Summary + Start ──────────────────────────────────────── */}
      <div className="p-4 space-y-3 bg-slate-50/50">

        {/* Summary pills */}
        <div className="grid grid-cols-2 gap-1">
          {[
            { label: 'Exams',      value: `${selectedExamsCount} selected`                         },
            { label: 'Questions',  value: `${effectiveTotalQ}Q`                                    },
            { label: 'Duration',   value: timed ? `${duration} min` : 'No limit'                   },
            { label: 'Difficulty', value: diffLabel                                                 },
            { label: 'Split',      value: usePerExamDist ? 'Custom per exam' : 'Auto-distributed'  },
            { label: 'Mode',       value: practiceMode ? 'Practice' : 'Standard'                   },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white border border-slate-100 px-2.5 py-1.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
              <p className="text-[11px] font-bold text-slate-800 truncate">{value}</p>
            </div>
          ))}
        </div>

        {/* Warnings */}
        {!canStart && selectedExamsCount < 2 && (
          <div className="flex items-center gap-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2">
            <Info className="h-3 w-3 flex-shrink-0" /> Select at least 2 exams to start
          </div>
        )}
        {usePerExamDist && examDistTotal === 0 && (
          <div className="flex items-center gap-2 text-[11px] text-red-600 bg-red-50 border border-red-200 px-3 py-2">
            <Info className="h-3 w-3 flex-shrink-0" /> Set question counts for each exam
          </div>
        )}
        {difficultyMode === 'CUSTOM' && !customDiffValid && (
          <div className="flex items-center gap-2 text-[11px] text-red-600 bg-red-50 border border-red-200 px-3 py-2">
            <Info className="h-3 w-3 flex-shrink-0" /> Difficulty percentages must add up to 100%
          </div>
        )}

        {/* Start */}
        <button
          onClick={onStart}
          disabled={!canSubmit}
          className="w-full h-11 flex items-center justify-center gap-2 bg-slate-900
            hover:bg-slate-800 text-white text-sm font-bold
            transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {starting
            ? <><Loader2 className="h-4 w-4 animate-spin" />Starting…</>
            : <><Play className="h-4 w-4 fill-white" />Start Simulator</>}
        </button>
      </div>
    </div>
  );
}