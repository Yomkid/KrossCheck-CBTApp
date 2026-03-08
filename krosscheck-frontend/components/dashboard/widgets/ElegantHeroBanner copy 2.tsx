'use client';

// components/dashboard/widgets/ElegantHeroBanner.tsx

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet } from 'lucide-react';
import Link from 'next/link';

const SLIDES = [
    {
        title:    'JAMB CBT + WAEC Past Questions',
        subtitle: 'Over 60,000 Real Exam Questions & Answers',
    },
    {
        title:    'JAMB CBT Practice Platform',
        subtitle: 'Simulate real exam conditions with our CBT platform',
    },
    {
        title:    'WAEC SSCE Complete Coverage',
        subtitle: 'All subjects covered with updated syllabus',
    },
    {
        title:    'Learn Anytime, Anywhere',
        subtitle: 'Mobile-friendly platform accessible 24/7 on all devices',
    },
];

interface Props {
    firstName?:      string;
    greeting?:       string;
    walletBalance?:  string | null;
    walletHref?:     string;
    onSubscribe?:    () => void;
    subscribeLabel?: string;
}

export default function ElegantHeroBanner({
    firstName,
    greeting       = 'Hello',
    walletBalance,
    walletHref     = '/dashboard/wallet',
    onSubscribe,
    subscribeLabel = 'Subscribe',
}: Props) {
    const [slide,  setSlide]  = useState(0);
    const [fading, setFading] = useState(false);

    const advance = (next: number) => {
        setFading(true);
        setTimeout(() => {
            setSlide(next);
            setFading(false);
        }, 250);
    };

    useEffect(() => {
        const t = setInterval(() => advance((slide + 1) % SLIDES.length), 5000);
        return () => clearInterval(t);
    }, [slide]);

    const current = SLIDES[slide];

    return (
        <Card className="w-full bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-5 sm:p-6 relative">

                {/* Decorative circles — right side, pointer-events off */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 w-24 h-24 bg-purple-500/20 rounded-full flex items-center justify-center pointer-events-none select-none">
                    <div className="w-14 h-14 bg-purple-500/30 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                {/* ── Top row: greeting + wallet ── */}
                <div className="flex items-start justify-between mb-3 relative z-10">
                    <div>
                        <p className="text-purple-300 text-[11px] font-medium tracking-widest uppercase leading-none mb-0.5">
                            {greeting}
                        </p>
                        {firstName && (
                            <h2 className="text-white text-base sm:text-lg font-bold leading-tight">
                                {firstName} 👋
                            </h2>
                        )}
                    </div>

                    {walletBalance != null && (
                        <Link href={walletHref}>
                            <div className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 transition-colors border border-white/20 rounded-full px-3 py-1.5 cursor-pointer">
                                <Wallet className="h-3 w-3 text-purple-300" />
                                <span className="text-white text-xs font-semibold tabular-nums">
                                    {walletBalance}
                                </span>
                            </div>
                        </Link>
                    )}
                </div>

                {/* ── Carousel: fixed height so banner never shifts ── */}
                <div className="relative z-10 max-w-sm pr-20">

                    {/* Fixed-height text area — tall enough for 2 lines each */}
                    <div className="h-16 relative overflow-hidden mb-2">
                        {SLIDES.map((s, i) => (
                            <div
                                key={i}
                                className="absolute inset-0 transition-opacity duration-250"
                                style={{ opacity: i === slide && !fading ? 1 : 0 }}
                            >
                                <p className="text-base sm:text-lg font-bold text-white leading-snug line-clamp-2">
                                    {s.title}
                                </p>
                                <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                                    {s.subtitle}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Dots — under the text */}
                    <div className="flex gap-1.5 mb-3">
                        {SLIDES.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => advance(i)}
                                className={`
                                    rounded-full transition-all duration-300
                                    ${i === slide
                                        ? 'w-4 h-1.5 bg-white'
                                        : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'}
                                `}
                            />
                        ))}
                    </div>

                    {/* CTA */}
                    <Button
                        onClick={onSubscribe}
                        className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-5 py-2 rounded-full shadow-lg hover:shadow-xl transition-all text-xs h-8"
                    >
                        {subscribeLabel}
                    </Button>
                </div>

            </CardContent>
        </Card>
    );
}