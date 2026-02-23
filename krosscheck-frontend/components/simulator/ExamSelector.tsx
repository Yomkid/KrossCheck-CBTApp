'use client';

// components/simulator/ExamSelector.tsx

import { useState, useMemo } from 'react';
import { Search, Check, X, Info, Star } from 'lucide-react';
import { SectorExam } from '@/types/simulator';

interface ExamSelectorProps {
  exams: SectorExam[];
  selectedExamIds: string[];
  onSelectExam: (examId: string) => void;
  sectorCode?: string;
  minSelection?: number;
  maxSelection?: number;
  requiredExamId?: string;
}

export function ExamSelector({
  exams,
  selectedExamIds,
  onSelectExam,
  sectorCode,
  minSelection = 2,
  maxSelection = 8,
  requiredExamId,
}: ExamSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredExams = useMemo(() => {
    if (!searchQuery) return exams;
    const q = searchQuery.toLowerCase();
    return exams.filter(e =>
      e.title.toLowerCase().includes(q) ||
      e.code?.toLowerCase().includes(q)
    );
  }, [exams, searchQuery]);

  const { required, selected, available } = useMemo(() => ({
    required:  filteredExams.filter(e => e.id === requiredExamId),
    selected:  filteredExams.filter(e => selectedExamIds.includes(e.id) && e.id !== requiredExamId),
    available: filteredExams.filter(e => !selectedExamIds.includes(e.id) && e.id !== requiredExamId),
  }), [filteredExams, selectedExamIds, requiredExamId]);

  const isMaxSelected = selectedExamIds.length >= maxSelection;

  const ExamRow = ({ exam, isRequired = false }: { exam: SectorExam; isRequired?: boolean }) => {
    const isSelected = selectedExamIds.includes(exam.id);
    const canToggle  = isSelected || !isMaxSelected;

    return (
      <div
        onClick={() => canToggle && onSelectExam(exam.id)}
        className={`
          group relative flex h-[64px] items-center overflow-hidden bg-white
          border transition-all duration-150
          ${!canToggle && !isSelected ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
          ${isSelected
            ? 'border-blue-400 bg-blue-50/60'
            : 'border-slate-100 shadow-sm hover:border-slate-300 hover:shadow-md'}
        `}
      >
        {/* Left accent */}
        <div className={`flex-shrink-0 w-1 h-full transition-colors
          ${isRequired ? 'bg-amber-400' : isSelected ? 'bg-blue-500' : 'bg-slate-200 group-hover:bg-slate-300'}`}
        />

        {/* Content */}
        <div className="flex-1 flex items-center px-3 min-w-0 gap-3">
          <div className="flex-1 min-w-0">
            <p className={`font-semibold text-[13px] truncate leading-tight
              ${isSelected ? 'text-blue-800' : 'text-slate-900'}`}>
              {exam.title}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              {exam.code && (
                <span className="text-[11px] text-slate-400 font-mono">{exam.code}</span>
              )}
              {exam.totalQuestions && (
                <>
                  <span className="text-slate-200">·</span>
                  <span className="text-[11px] text-slate-400 font-mono">{exam.totalQuestions}Q</span>
                </>
              )}
              {isRequired && (
                <>
                  <span className="text-slate-200">·</span>
                  <span className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-600">
                    <Star className="h-2.5 w-2.5 fill-amber-500" /> Required
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Check indicator */}
          <div className={`flex-shrink-0 w-5 h-5 flex items-center justify-center transition-all
            ${isSelected ? 'bg-blue-600' : 'border border-slate-200 bg-white'}`}>
            {isSelected && <Check className="h-3 w-3 text-white stroke-[2.5]" />}
          </div>
        </div>
      </div>
    );
  };

  const SectionLabel = ({ label, count, action }: { label: string; count?: number; action?: React.ReactNode }) => (
    <div className="flex items-center justify-between mb-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}{count !== undefined ? ` (${count})` : ''}
      </p>
      {action}
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Search + counter ── */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search exams…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-8 bg-white border border-slate-200 text-[13px]
              text-slate-900 placeholder:text-slate-400 outline-none
              focus:border-slate-400 transition-colors"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Selection counter */}
        <div className="flex-shrink-0 flex items-center gap-1.5 h-9 px-3 bg-slate-900 text-white text-[12px] font-semibold">
          <span className="font-mono">{selectedExamIds.length}</span>
          <span className="text-white/40">/</span>
          <span className="font-mono text-white/60">{maxSelection}</span>
        </div>
      </div>

      {/* ── JAMB notice ── */}
      {sectorCode === 'JAMB' && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 px-3 py-2.5 mb-4">
          <Info className="h-3.5 w-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-[12px] text-amber-800 leading-relaxed">
            <span className="font-bold">JAMB:</span> English is compulsory. Select 3 additional subjects from your field.
          </p>
        </div>
      )}

      {/* ── Max selection notice ── */}
      {isMaxSelected && (
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-2 mb-4">
          <Info className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
          <p className="text-[12px] text-blue-800">
            Maximum reached. Deselect an exam to choose a different one.
          </p>
        </div>
      )}

      <div className="space-y-5">

        {/* Required */}
        {required.length > 0 && (
          <div>
            <SectionLabel label="Required" />
            <div className="flex flex-col gap-1.5">
              {required.map(e => <ExamRow key={e.id} exam={e} isRequired />)}
            </div>
          </div>
        )}

        {/* Selected */}
        {selected.length > 0 && (
          <div>
            <SectionLabel
              label="Selected"
              count={selected.length}
              action={
                <button
                  onClick={() => selected.forEach(e => onSelectExam(e.id))}
                  className="flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:text-red-700 transition-colors">
                  <X className="h-3 w-3" /> Clear all
                </button>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {selected.map(e => <ExamRow key={e.id} exam={e} />)}
            </div>
          </div>
        )}

        {/* Available */}
        {available.length > 0 && (
          <div>
            <SectionLabel label="Available" count={available.length} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {available.map(e => <ExamRow key={e.id} exam={e} />)}
            </div>
          </div>
        )}

        {/* Empty */}
        {filteredExams.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-slate-400">No exams found for "{searchQuery}"</p>
            <button onClick={() => setSearchQuery('')}
              className="text-xs text-blue-600 hover:underline mt-2">Clear search</button>
          </div>
        )}
      </div>
    </div>
  );
}