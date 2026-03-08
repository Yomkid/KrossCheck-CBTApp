'use client';

// components/dashboard/widgets/DidYouKnow.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Rotating "Did you know?" facts. Cycles automatically every 8 seconds.
// Facts are dummy data for now — replace with API data by passing `facts` prop.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Fact {
    id:       string;
    text:     string;
    category: string;  // e.g. "Science", "History", "Mathematics"
    emoji:    string;
}

// ─── Dummy facts (replace by passing `facts` prop) ───────────────────────────

const DUMMY_FACTS: Fact[] = [
    {
        id: '1',
        category: 'Biology',
        emoji: '🧬',
        text: 'The human body has around 37 trillion cells — roughly 3.7 × 10¹³.',
    },
    {
        id: '2',
        category: 'Mathematics',
        emoji: '🔢',
        text: 'Zero is the only number that cannot be represented in Roman numerals.',
    },
    {
        id: '3',
        category: 'Physics',
        emoji: '⚡',
        text: 'Lightning is about five times hotter than the surface of the sun — reaching 30,000 K.',
    },
    {
        id: '4',
        category: 'Chemistry',
        emoji: '⚗️',
        text: 'A single teaspoon of water contains about 2 × 10²³ molecules of H₂O.',
    },
    {
        id: '5',
        category: 'History',
        emoji: '🏛️',
        text: 'The Great Wall of China was built over many centuries — spanning from the 7th century BC to the 17th century AD.',
    },
    {
        id: '6',
        category: 'Geography',
        emoji: '🌍',
        text: 'Nigeria is the most populous country in Africa, with over 220 million people.',
    },
    {
        id: '7',
        category: 'Literature',
        emoji: '📚',
        text: 'Shakespeare invented over 1,700 words still used in the English language today.',
    },
    {
        id: '8',
        category: 'Economics',
        emoji: '📈',
        text: 'The word "salary" comes from the Latin "salarium" — Roman soldiers were sometimes paid in salt.',
    },
];

const CATEGORY_COLOURS: Record<string, string> = {
    Biology:     'text-emerald-600 bg-emerald-50',
    Mathematics: 'text-blue-600    bg-blue-50',
    Physics:     'text-violet-600  bg-violet-50',
    Chemistry:   'text-orange-600  bg-orange-50',
    History:     'text-amber-600   bg-amber-50',
    Geography:   'text-cyan-600    bg-cyan-50',
    Literature:  'text-rose-600    bg-rose-50',
    Economics:   'text-indigo-600  bg-indigo-50',
};

const AUTO_ADVANCE_MS = 8_000;

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    /** Pass real facts here when the endpoint exists. Falls back to dummies. */
    facts?: Fact[];
}

export function DidYouKnow({ facts: propFacts }: Props) {
    const facts = propFacts?.length ? propFacts : DUMMY_FACTS;

    const [index,  setIndex]  = useState(() =>
        Math.floor(Date.now() / 86_400_000) % facts.length  // different each day
    );
    const [fading, setFading] = useState(false);

    const go = useCallback((next: number) => {
        setFading(true);
        setTimeout(() => {
            setIndex((next + facts.length) % facts.length);
            setFading(false);
        }, 200);
    }, [facts.length]);

    // Auto-advance
    useEffect(() => {
        const t = setInterval(() => go(index + 1), AUTO_ADVANCE_MS);
        return () => clearInterval(t);
    }, [index, go]);

    const fact    = facts[index];
    const colours = CATEGORY_COLOURS[fact.category] ?? 'text-slate-600 bg-slate-100';

    return (
        <Card className="border border-slate-100 shadow-none">
            <CardContent className="p-4 space-y-3">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center">
                            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                        </div>
                        <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                            Did You Know?
                        </span>
                    </div>

                    {/* Dot indicators */}
                    <div className="flex gap-1">
                        {facts.slice(0, 6).map((_, i) => (
                            <button
                                key={i}
                                onClick={() => go(i)}
                                className={`
                                    w-1.5 h-1.5 rounded-full transition-all duration-200
                                    ${i === index % 6
                                        ? 'bg-violet-500 w-3'
                                        : 'bg-slate-200 hover:bg-slate-300'}
                                `}
                            />
                        ))}
                    </div>
                </div>

                {/* Fact body */}
                <div
                    className="transition-opacity duration-200"
                    style={{ opacity: fading ? 0 : 1 }}
                >
                    {/* Emoji + category */}
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl leading-none">{fact.emoji}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colours}`}>
                            {fact.category}
                        </span>
                    </div>

                    {/* Fact text */}
                    <p className="text-sm text-slate-700 leading-relaxed">
                        {fact.text}
                    </p>
                </div>

                {/* Prev / Next controls */}
                <div className="flex items-center justify-between pt-1">
                    <button
                        onClick={() => go(index - 1)}
                        className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
                    >
                        <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </button>

                    <span className="text-[10px] text-slate-300 tabular-nums">
                        {index + 1} / {facts.length}
                    </span>

                    <button
                        onClick={() => go(index + 1)}
                        className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
                    >
                        Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                </div>

            </CardContent>
        </Card>
    );
}