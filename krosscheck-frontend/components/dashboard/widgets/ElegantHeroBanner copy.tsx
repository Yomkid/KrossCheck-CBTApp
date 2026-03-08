'use client';

// components/dashboard/widgets/ElegantHeroBanner.tsx
//
// Combines:
//   • Greeting  ("Good morning, Tunde!")
//   • Wallet balance shortcut (top-right)
//   • Promotional slide carousel
//   • Subscribe CTA
//
// Props let the dashboard page inject live data.
// Everything degrades gracefully if props are omitted.

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet } from 'lucide-react';
import Link from 'next/link';

// ─── Slides ───────────────────────────────────────────────────────────────────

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

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    firstName?:      string;
    greeting?:       string;       // "Good morning" etc.
    walletBalance?:  string | null; // pre-formatted, e.g. "₦4,200.00" — null = hide
    walletHref?:     string;       // defaults to /dashboard/wallet
    onSubscribe?:    () => void;
    subscribeLabel?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ElegantHeroBanner({
    firstName,
    greeting      = 'Hello',
    walletBalance,
    walletHref    = '/dashboard/wallet',
    onSubscribe,
    subscribeLabel = 'Subscribe',
}: Props) {
    const [slide, setSlide] = useState(0);
    const [fading, setFading] = useState(false);

    const advance = (next: number) => {
        setFading(true);
        setTimeout(() => {
            setSlide(next);
            setFading(false);
        }, 300);
    };

    useEffect(() => {
        const t = setInterval(() => {
            advance((slide + 1) % SLIDES.length);
        }, 5000);
        return () => clearInterval(t);
    }, [slide]);

    const current = SLIDES[slide];

    return (
        <Card className="w-full bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-6 sm:p-8 relative">

                {/* Decorative circles */}
                <div className="absolute right-6 top-1/2 -translate-y-1/2 w-28 h-28 sm:w-36 sm:h-36 bg-purple-500/20 rounded-full flex items-center justify-center pointer-events-none">
                    <div className="w-18 h-18 sm:w-24 sm:h-24 bg-purple-500/30 rounded-full flex items-center justify-center">
                        <svg className="w-10 h-10 sm:w-12 sm:h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                {/* ── Top row: greeting + wallet ── */}
                <div className="flex items-center justify-between mb-4 relative z-10">
                    {/* Greeting */}
                    <div>
                        <p className="text-purple-300 text-xs font-medium tracking-wide uppercase">
                            {greeting}
                        </p>
                        {firstName && (
                            <h2 className="text-white text-lg sm:text-xl font-bold leading-tight">
                                {firstName} 👋
                            </h2>
                        )}
                    </div>

                    {/* Wallet pill */}
                    {walletBalance !== undefined && walletBalance !== null && (
                        <Link href={walletHref}>
                            <div className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 transition-colors border border-white/20 rounded-full px-3 py-1.5 cursor-pointer">
                                <Wallet className="h-3.5 w-3.5 text-purple-300" />
                                <span className="text-white text-xs font-semibold tabular-nums">
                                    {walletBalance}
                                </span>
                            </div>
                        </Link>
                    )}
                </div>

                {/* ── Promo carousel ── */}
                <div className="relative z-10 max-w-md">
                    {/* Slide text */}
                    <div
                        className="mb-5 transition-opacity duration-300"
                        style={{ opacity: fading ? 0 : 1 }}
                    >
                        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-1 leading-tight">
                            {current.title}
                        </h1>
                        <p className="text-sm sm:text-base text-gray-300">
                            {current.subtitle}
                        </p>
                    </div>

                    {/* CTA + dots */}
                    <div className="flex items-center gap-4">
                        <Button
                            onClick={onSubscribe}
                            className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-6 py-2.5 rounded-full shadow-lg hover:shadow-xl transition-all text-sm"
                        >
                            {subscribeLabel}
                        </Button>

                        {/* Slide dots */}
                        <div className="flex gap-1.5">
                            {SLIDES.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => advance(i)}
                                    className={`
                                        rounded-full transition-all duration-300
                                        ${i === slide
                                            ? 'w-4 h-1.5 bg-white'
                                            : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/60'}
                                    `}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}