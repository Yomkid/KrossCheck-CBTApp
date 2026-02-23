'use client';

// components/simulator/ConfigurationPanel.tsx

import { useState, useEffect, useMemo } from 'react';
import {
  Play, Clock, Lightbulb, Target, Zap,
  TrendingUp, Brain, ChevronDown, ChevronUp,
  Minus, Plus, Info, Loader2, Check
} from 'lucide-react';
import { SectorExam } from '@/types/simulator';

/* ─── Types ──────────────────────────────────────────────────────── */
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
  /* Custom distribution per exam */
  distribution?: Record<string, number>;
  onDistributionChange?: (dist: Record<string, number>) => void;
  /* Custom difficulty distribution */
  difficultyDistribution?: { easy: number; medium: number; hard: number };
  onDifficultyDistributionChange?: (dist: { easy: number; medium: number; hard: number }) => void;
  /* Selected exams (needed for per-exam distribution) */
  selectedExams?: SectorExam[];
  selectedExamsCount: number;
  sectorName: string;
  onStart: () => void;
  starting: boolean;
  canStart: boolean;
}

/* ─── Constants ──────────────────────────────────────────────────── */
const DIFFICULTY_OPTIONS = [
  { value: 'BALANCED',       label: 'Balanced',      desc: '40% Easy · 40% Medium · 20% Hard', icon: TrendingUp  },
  { value: 'REALISTIC',      label: 'Realistic',     desc: '30% Easy · 50% Medium · 20% Hard', icon: Target      },
  { value: 'EASY_PRACTICE',  label: 'Easy Practice', desc: '70% Easy · 25% Medium · 5% Hard',  icon: Lightbulb   },
  { value: 'CHALLENGING',    label: 'Challenging',   desc: '20% Easy · 40% Medium · 40% Hard', icon: Zap         },
  { value: 'ALL_DIFFICULTIES',label:'All Equal',     desc: '~33% each',                        icon: Brain       },
  { value: 'CUSTOM',         label: 'Custom',        desc: 'Set your own percentages',          icon: Target      },
];

const PRESETS_Q = [20, 40, 60, 100];
const MIN_Q = 10;
const MAX_Q = 200;

/* ─── Small helpers ─────────────────────────────────────────────── */
function Toggle({ checked, onChange, id }: { checked: boolean; onChange: (v: boolean) => void; id: string }) {
  return (
    <button
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 rounded-full transition-colors duration-200
        ${checked ? 'bg-slate-900' : 'bg-slate-200'}`}
    >
      <span className={`inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform duration-200
        ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}

function Section({ title, children, defaultOpen = true }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between w-full px-4 py-3 text-left"
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</span>
        {open
          ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
      </button>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

/* ─── Custom slider using input[type=range] — avoids off-by-one ── */
function RangeSlider({ min, max, step, value, onChange }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={e => {
        // parseInt avoids floating point and step rounding issues
        const raw = parseInt(e.target.value, 10);
        // Clamp explicitly to [min, max]
        onChange(Math.min(max, Math.max(min, raw)));
      }}
      className="w-full h-1.5 appearance-none rounded-full bg-slate-200 accent-slate-900
        cursor-pointer [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
        [&::-webkit-slider-thumb]:bg-slate-900 [&::-webkit-slider-thumb]:shadow-sm"
    />
  );
}

function NumberStepper({ value, onChange, min, max, step = 1, label }: {
  value: number; onChange: (v: number) => void;
  min: number; max: number; step?: number; label?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="flex-1 text-[12px] text-slate-600 truncate">{label}</span>}
      <div className="flex items-center border border-slate-200 bg-white">
        <button
          onClick={() => onChange(Math.max(min, value - step))}
          disabled={value <= min}
          className="w-7 h-7 flex items-center justify-center text-slate-500
            hover:bg-slate-50 disabled:opacity-30 transition-colors border-r border-slate-200"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="w-10 text-center text-[13px] font-semibold text-slate-900 font-mono">
          {value}
        </span>
        <button
          onClick={() => onChange(Math.min(max, value + step))}
          disabled={value >= max}
          className="w-7 h-7 flex items-center justify-center text-slate-500
            hover:bg-slate-50 disabled:opacity-30 transition-colors border-l border-slate-200"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

/* ─── Main Component ────────────────────────────────────────────── */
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

  // ── Per-exam distribution state ──────────────────────────────────
  // Auto-populate when selectedExams or totalQuestions changes
  const [examDist, setExamDist] = useState<Record<string, number>>({});
  const useCustomDist = difficultyMode === 'CUSTOM';

  useEffect(() => {
    if (selectedExams.length === 0) return;
    // Evenly distribute totalQuestions across selected exams
    const base  = Math.floor(totalQuestions / selectedExams.length);
    const extra = totalQuestions - base * selectedExams.length;
    const next: Record<string, number> = {};
    selectedExams.forEach((e, i) => {
      next[e.id] = base + (i === 0 ? extra : 0);
    });
    setExamDist(next);
  }, [selectedExams.length, totalQuestions]);

  // Sync to parent whenever exam dist changes (for CUSTOM mode)
  useEffect(() => {
    if (useCustomDist && onDistributionChange) {
      onDistributionChange(examDist);
    }
  }, [examDist, useCustomDist]);

  const examDistTotal = Object.values(examDist).reduce((a, b) => a + b, 0);
  const examDistValid = examDistTotal === totalQuestions;

  // ── Custom difficulty distribution ───────────────────────────────
  const customDiffTotal = difficultyDistribution.easy + difficultyDistribution.medium + difficultyDistribution.hard;
  const customDiffValid = customDiffTotal === 100;

  const updateCustomDiff = (key: 'easy' | 'medium' | 'hard', val: number) => {
    if (!onDifficultyDistributionChange) return;
    onDifficultyDistributionChange({ ...difficultyDistribution, [key]: val });
  };

  // ── Recommended duration ─────────────────────────────────────────
  const recommendedDuration = Math.ceil(totalQuestions * 1.5);

  // ── Summary ──────────────────────────────────────────────────────
  const diffLabel = DIFFICULTY_OPTIONS.find(o => o.value === difficultyMode)?.label ?? difficultyMode;

  return (
    <div
      className="bg-white border border-slate-200 shadow-sm overflow-hidden"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-900">
        <p className="text-[11px] font-bold uppercase tracking-wider text-white/50">Configuration</p>
        <h2 className="text-sm font-bold text-white mt-0.5 truncate">{sectorName}</h2>
      </div>

      {/* ══ SECTION: Questions ══════════════════════════════════════ */}
      <Section title="Questions">
        {/* Preset chips */}
        <div className="flex items-center gap-1.5">
          {PRESETS_Q.map(n => (
            <button
              key={n}
              onClick={() => onTotalQuestionsChange(n)}
              className={`flex-1 h-7 text-[12px] font-semibold border transition-colors
                ${totalQuestions === n
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}
            >
              {n}
            </button>
          ))}
        </div>

        {/* Slider — native input range, no off-by-one */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-slate-500">Total questions</span>
            <span className="text-[13px] font-bold text-slate-900 font-mono">{totalQuestions}</span>
          </div>
          <RangeSlider
            min={MIN_Q} max={MAX_Q} step={5}
            value={totalQuestions}
            onChange={onTotalQuestionsChange}
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{MIN_Q}</span><span>{MAX_Q}</span>
          </div>
        </div>
      </Section>

      {/* ══ SECTION: Per-exam distribution (CUSTOM mode) ══════════ */}
      {useCustomDist && selectedExams.length > 0 && (
        <Section title="Questions per exam" defaultOpen>
          <p className="text-[11px] text-slate-400 -mt-1 mb-1">
            Adjust how many questions come from each exam.
            Total must equal <span className="font-bold text-slate-700">{totalQuestions}</span>.
          </p>

          <div className="space-y-2">
            {selectedExams.map(exam => (
              <NumberStepper
                key={exam.id}
                label={exam.title}
                value={examDist[exam.id] ?? 0}
                min={0}
                max={totalQuestions}
                step={1}
                onChange={val => {
                  const next = { ...examDist, [exam.id]: val };
                  setExamDist(next);
                }}
              />
            ))}
          </div>

          {/* Validation indicator */}
          <div className={`flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 mt-1
            ${examDistValid ? 'text-emerald-600' : 'text-red-500'}`}>
            <span>Total allocated</span>
            <span className="font-bold font-mono">{examDistTotal} / {totalQuestions}</span>
          </div>

          {!examDistValid && (
            <p className="text-[11px] text-red-500 flex items-center gap-1">
              <Info className="h-3 w-3" />
              Distribute exactly {totalQuestions} questions across exams
            </p>
          )}
        </Section>
      )}

      {/* ══ SECTION: Duration ══════════════════════════════════════ */}
      <Section title="Timer">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-slate-800">Timed mode</p>
            <p className="text-[11px] text-slate-400">{timed ? 'Timer enabled' : 'No time limit'}</p>
          </div>
          <Toggle id="timed" checked={timed} onChange={onTimedChange} />
        </div>

        {timed && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-slate-500">Duration</span>
              <span className="text-[13px] font-bold text-slate-900 font-mono">{duration} min</span>
            </div>
            <RangeSlider
              min={5} max={180} step={5}
              value={duration}
              onChange={onDurationChange}
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>5 min</span>
              <button
                onClick={() => onDurationChange(recommendedDuration)}
                className="text-blue-600 hover:underline font-medium"
              >
                Use recommended ({recommendedDuration} min)
              </button>
              <span>180 min</span>
            </div>
          </div>
        )}
      </Section>

      {/* ══ SECTION: Practice mode ════════════════════════════════ */}
      <Section title="Mode">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-slate-800">Practice mode</p>
            <p className="text-[11px] text-slate-400">See correct answers after each question</p>
          </div>
          <Toggle id="practice" checked={practiceMode} onChange={onPracticeModeChange} />
        </div>
      </Section>

      {/* ══ SECTION: Difficulty ═══════════════════════════════════ */}
      <Section title="Difficulty">
        <div className="space-y-1">
          {DIFFICULTY_OPTIONS.map(({ value, label, desc, icon: Icon }) => {
            const active = difficultyMode === value;
            return (
              <button
                key={value}
                onClick={() => onDifficultyModeChange(value)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left border transition-all
                  ${active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-100 bg-slate-50 hover:border-slate-300 text-slate-700'}`}
              >
                <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-[12px] font-semibold ${active ? 'text-white' : 'text-slate-800'}`}>{label}</p>
                  <p className={`text-[10px] truncate ${active ? 'text-white/60' : 'text-slate-400'}`}>{desc}</p>
                </div>
                {active && <Check className="h-3 w-3 text-white flex-shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Custom difficulty percentages */}
        {difficultyMode === 'CUSTOM' && (
          <div className="space-y-2 mt-2 pt-3 border-t border-slate-100">
            <p className="text-[11px] text-slate-400 mb-1">Set percentages (must sum to 100%)</p>
            {(['easy', 'medium', 'hard'] as const).map(key => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-slate-600 capitalize w-14">{key}</span>
                <div className="flex-1">
                  <RangeSlider
                    min={0} max={100} step={5}
                    value={difficultyDistribution[key]}
                    onChange={val => updateCustomDiff(key, val)}
                  />
                </div>
                <span className="w-8 text-right text-[12px] font-bold font-mono text-slate-800">
                  {difficultyDistribution[key]}%
                </span>
              </div>
            ))}
            <div className={`flex justify-between text-[11px] pt-1 border-t border-slate-100
              ${customDiffValid ? 'text-emerald-600' : 'text-red-500'}`}>
              <span>Total</span>
              <span className="font-bold font-mono">{customDiffTotal}%</span>
            </div>
            {!customDiffValid && (
              <p className="text-[11px] text-red-500 flex items-center gap-1">
                <Info className="h-3 w-3" /> Must sum to exactly 100%
              </p>
            )}
          </div>
        )}
      </Section>

      {/* ══ Summary & Start ═══════════════════════════════════════ */}
      <div className="p-4 space-y-3">
        {/* Summary grid */}
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: 'Exams',      value: `${selectedExamsCount} selected` },
            { label: 'Questions',  value: String(totalQuestions) },
            { label: 'Duration',   value: timed ? `${duration} min` : 'Unlimited' },
            { label: 'Difficulty', value: diffLabel },
            { label: 'Mode',       value: practiceMode ? 'Practice' : 'Standard' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-slate-50 border border-slate-100 px-3 py-2">
              <p className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</p>
              <p className="text-[12px] font-bold text-slate-800 truncate mt-0.5">{value}</p>
            </div>
          ))}
        </div>

        {/* Validation messages */}
        {!canStart && selectedExamsCount < 2 && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-1.5">
            <Info className="h-3 w-3 flex-shrink-0" />
            Select at least 2 exams to start
          </p>
        )}
        {useCustomDist && !examDistValid && selectedExams.length > 0 && (
          <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-1.5">
            <Info className="h-3 w-3 flex-shrink-0" />
            Fix question distribution before starting
          </p>
        )}
        {difficultyMode === 'CUSTOM' && !customDiffValid && (
          <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-1.5">
            <Info className="h-3 w-3 flex-shrink-0" />
            Difficulty percentages must sum to 100%
          </p>
        )}

        {/* Start button */}
        <button
          onClick={onStart}
          disabled={
            !canStart || starting ||
            (difficultyMode === 'CUSTOM' && !customDiffValid) ||
            (useCustomDist && selectedExams.length > 0 && !examDistValid)
          }
          className="w-full h-11 flex items-center justify-center gap-2
            bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold
            transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {starting
            ? <><Loader2 className="h-4 w-4 animate-spin" /> Starting…</>
            : <><Play className="h-4 w-4 fill-white" /> Start Simulator</>}
        </button>
      </div>
    </div>
  );
}