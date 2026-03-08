'use client';

// components/dashboard/widgets/QuestionOfTheDay.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Shows a random multiple-choice question each day.
// Currently uses dummy data. To wire up a real endpoint later:
//   1. Create  GET /questions/random?limit=1  on the backend
//      (query your Question table, pick a random isActive record)
//   2. Pass the fetched question as the `question` prop from the dashboard page
//   3. Remove the DUMMY_QUESTIONS fallback below
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { CheckCircle2, XCircle, Lightbulb, RefreshCw, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DailyQuestion {
    id:            string;
    text:          string;
    options:       { key: string; value: string }[];
    correctAnswer: string;   // key, e.g. "B"
    explanation?:  string;
    subject?:      string;   // e.g. "Biology", "Mathematics"
    difficulty?:   'easy' | 'medium' | 'hard';
}

// ─── Dummy data (remove once real endpoint is ready) ─────────────────────────

const DUMMY_QUESTIONS: DailyQuestion[] = [
    {
        id: '1',
        subject: 'Biology',
        difficulty: 'medium',
        text: 'Which organelle is responsible for producing ATP through cellular respiration?',
        options: [
            { key: 'A', value: 'Nucleus' },
            { key: 'B', value: 'Mitochondria' },
            { key: 'C', value: 'Ribosome' },
            { key: 'D', value: 'Golgi apparatus' },
        ],
        correctAnswer: 'B',
        explanation: 'Mitochondria are the powerhouse of the cell, generating ATP via oxidative phosphorylation during cellular respiration.',
    },
    {
        id: '2',
        subject: 'Mathematics',
        difficulty: 'easy',
        text: 'If 3x + 7 = 22, what is the value of x?',
        options: [
            { key: 'A', value: '3' },
            { key: 'B', value: '4' },
            { key: 'C', value: '5' },
            { key: 'D', value: '6' },
        ],
        correctAnswer: 'C',
        explanation: 'Subtract 7 from both sides: 3x = 15, then divide by 3: x = 5.',
    },
    {
        id: '3',
        subject: 'Chemistry',
        difficulty: 'medium',
        text: 'What is the chemical formula for sulfuric acid?',
        options: [
            { key: 'A', value: 'HCl' },
            { key: 'B', value: 'H₂SO₃' },
            { key: 'C', value: 'H₂SO₄' },
            { key: 'D', value: 'HNO₃' },
        ],
        correctAnswer: 'C',
        explanation: 'Sulfuric acid (H₂SO₄) is a strong diprotic acid commonly used in industrial processes.',
    },
    {
        id: '4',
        subject: 'Physics',
        difficulty: 'hard',
        text: "According to Newton's second law, force equals mass multiplied by what?",
        options: [
            { key: 'A', value: 'Velocity' },
            { key: 'B', value: 'Speed' },
            { key: 'C', value: 'Acceleration' },
            { key: 'D', value: 'Momentum' },
        ],
        correctAnswer: 'C',
        explanation: "F = ma. Newton's second law states that force equals mass times acceleration.",
    },
    {
        id: '5',
        subject: 'English',
        difficulty: 'easy',
        text: 'Which of the following is a synonym for "eloquent"?',
        options: [
            { key: 'A', value: 'Clumsy' },
            { key: 'B', value: 'Articulate' },
            { key: 'C', value: 'Silent' },
            { key: 'D', value: 'Confused' },
        ],
        correctAnswer: 'B',
        explanation: 'Eloquent means fluent or persuasive in speaking or writing — the closest synonym is "articulate".',
    },
];

function getDailyQuestion(questions: DailyQuestion[]): DailyQuestion {
    // Same question for the whole day — rotates daily using date as seed
    const dayIndex = Math.floor(Date.now() / 86_400_000) % questions.length;
    return questions[dayIndex];
}

// ─── Difficulty badge ─────────────────────────────────────────────────────────

function DifficultyBadge({ level }: { level?: string }) {
    const map: Record<string, { label: string; className: string }> = {
        easy:   { label: 'Easy',   className: 'bg-emerald-100 text-emerald-700' },
        medium: { label: 'Medium', className: 'bg-amber-100  text-amber-700'   },
        hard:   { label: 'Hard',   className: 'bg-red-100    text-red-700'     },
    };
    const d = map[level ?? ''];
    if (!d) return null;
    return (
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${d.className}`}>
            {d.label}
        </span>
    );
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    /** Pass a real question here once the endpoint is ready. Falls back to daily dummy. */
    question?: DailyQuestion | null;
}

export function QuestionOfTheDay({ question: propQuestion }: Props) {
    const question = propQuestion ?? getDailyQuestion(DUMMY_QUESTIONS);

    const [selected,  setSelected]  = useState<string | null>(null);
    const [revealed,  setRevealed]  = useState(false);
    const [overrideQ, setOverrideQ] = useState<DailyQuestion | null>(null);

    const active = overrideQ ?? question;
    const answered = selected !== null;
    const correct  = selected === active.correctAnswer;

    const handleSelect = (key: string) => {
        if (revealed) return;
        setSelected(key);
        setRevealed(true);
    };

    const handleNext = () => {
        // Pick a random different question from dummies for "try another"
        const others = DUMMY_QUESTIONS.filter((q) => q.id !== active.id);
        setOverrideQ(others[Math.floor(Math.random() * others.length)]);
        setSelected(null);
        setRevealed(false);
    };

    return (
        <Card className="border border-slate-100 shadow-none">
            <CardContent className="p-4 space-y-3">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
                            <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                        </div>
                        <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                            Question of the Day
                        </span>
                    </div>
                    <button
                        onClick={handleNext}
                        title="Try another question"
                        className="w-6 h-6 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors"
                    >
                        <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                </div>

                {/* Subject + difficulty */}
                <div className="flex items-center gap-2">
                    {active.subject && (
                        <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                            {active.subject}
                        </span>
                    )}
                    <DifficultyBadge level={active.difficulty} />
                </div>

                {/* Question text */}
                <p className="text-sm font-medium text-slate-800 leading-snug">
                    {active.text}
                </p>

                {/* Options */}
                <div className="space-y-1.5">
                    {active.options.map((opt) => {
                        const isCorrect  = opt.key === active.correctAnswer;
                        const isSelected = opt.key === selected;

                        let bg = 'bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300';
                        if (revealed && isCorrect)         bg = 'bg-emerald-50 border-emerald-400';
                        else if (revealed && isSelected)   bg = 'bg-red-50 border-red-400';

                        return (
                            <button
                                key={opt.key}
                                onClick={() => handleSelect(opt.key)}
                                disabled={revealed}
                                className={`
                                    w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left
                                    transition-all duration-150 disabled:cursor-default
                                    ${bg}
                                `}
                            >
                                {/* Key bubble */}
                                <span className={`
                                    flex-shrink-0 w-5 h-5 rounded-full text-[10px] font-bold
                                    flex items-center justify-center
                                    ${revealed && isCorrect  ? 'bg-emerald-500 text-white' :
                                      revealed && isSelected ? 'bg-red-500 text-white'     :
                                      'bg-slate-200 text-slate-600'}
                                `}>
                                    {opt.key}
                                </span>

                                <span className="text-xs text-slate-700 flex-1">{opt.value}</span>

                                {/* Result icon */}
                                {revealed && isCorrect  && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />}
                                {revealed && isSelected && !isCorrect && <XCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />}
                            </button>
                        );
                    })}
                </div>

                {/* Explanation */}
                {revealed && active.explanation && (
                    <div className={`
                        rounded-lg px-3 py-2 text-xs leading-relaxed
                        ${correct ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-700'}
                    `}>
                        <span className="font-semibold">{correct ? '✓ Correct! ' : '✗ Not quite. '}</span>
                        {active.explanation}
                    </div>
                )}

                {/* Next button */}
                {revealed && (
                    <button
                        onClick={handleNext}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors border border-blue-100"
                    >
                        Try another <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                )}
            </CardContent>
        </Card>
    );
}