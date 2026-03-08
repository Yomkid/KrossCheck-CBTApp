'use client';

// components/dashboard/widgets/ElegantHeroBanner.tsx

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, EyeOff, Eye } from 'lucide-react';
import Link from 'next/link';

// ─── Slides ───────────────────────────────────────────────────────────────────
// Each slide can optionally have a `cta` label + `href` to deep-link the button.
// If no `href`, the onSubscribe prop is called instead.

const SLIDES = [
    {
        tag:      'Exam Prep',
        title:    'Ace JAMB, WAEC & NECO',
        subtitle: 'Over 60,000 past questions with detailed explanations — practice until exam day.',
        cta:      'Start Practising',
        href:     '/dashboard/exams',
    },
    {
        tag:      'CBT Simulator',
        title:    'Feel the Real Exam Pressure',
        subtitle: 'Timed, full-screen CBT simulation that mirrors the actual JAMB exam environment.',
        cta:      'Try Simulator',
        href:     '/dashboard/simulator',
    },
    {
        tag:      'Multi-Tenant Platform',
        title:    'Built for Schools & Organisations',
        subtitle: 'Create custom exams, manage students and track performance — all under your own space.',
        cta:      'Learn More',
        href:     '/dashboard/sectors',
    },
    {
        tag:      'Admissions',
        title:    'Streamline Your Admission Process',
        subtitle: 'From course crosschecks to result verification — KrossCheck handles the academic pipeline.',
        cta:      'Explore',
        href:     '/dashboard/sectors',
    },
    {
        tag:      'Services',
        title:    'Buy JAMB e-Pins Instantly',
        subtitle: 'Purchase JAMB registration pins, WAEC scratch cards and more — right from your wallet.',
        cta:      'Buy Now',
        href:     '/dashboard/services',
    },
];

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    firstName?:      string;
    greeting?:       string;
    walletBalance?:  string | null;   // pre-formatted "₦4,200.00" — null = hide pill
    walletHref?:     string;
    onSubscribe?:    () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ElegantHeroBanner({
    firstName,
    greeting      = 'Hello',
    walletBalance,
    walletHref    = '/dashboard/wallet',
    onSubscribe,
}: Props) {
    const [slide,   setSlide]   = useState(0);
    const [fading,  setFading]  = useState(false);
    const [hidden,  setHidden]  = useState(false);   // blur/hide balance

    const advance = (next: number) => {
        setFading(true);
        setTimeout(() => { setSlide(next); setFading(false); }, 250);
    };

    useEffect(() => {
        const t = setInterval(() => advance((slide + 1) % SLIDES.length), 5500);
        return () => clearInterval(t);
    }, [slide]);

    const current = SLIDES[slide];

    return (
        <Card className="w-full bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-5 sm:p-6 lg:p-7 relative">

                {/* Decorative bg circles */}
                <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-24 h-24 sm:w-32 sm:h-32 bg-purple-500/20 rounded-full flex items-center justify-center pointer-events-none select-none">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 bg-purple-500/30 rounded-full flex items-center justify-center">
                        <svg className="w-7 h-7 sm:w-10 sm:h-10 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                {/* ── Greeting row ─────────────────────────────────── */}
                <div className="flex items-start justify-between relative z-10">

                    {/* Left: greeting text + underline accent */}
                    <div className="flex flex-col">
                        <p className="text-purple-300 text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase leading-none mb-1">
                            {greeting}
                        </p>

                        {firstName && (
                            <>
                                <h2 className="text-white text-base sm:text-xl font-bold leading-tight">
                                    {firstName} 👋
                                </h2>
                                {/* Underline — same width as name, thin gradient line */}
                                <div className="mt-1.5 h-[2px] w-full rounded-full bg-gradient-to-r from-purple-400 via-purple-300 to-transparent" />
                            </>
                        )}
                    </div>

                    {/* Right: wallet pill with hide/show toggle */}
                    {walletBalance != null && (
                        <div className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full pl-2.5 pr-1.5 py-1.5 flex-shrink-0 ml-4">
                            <Wallet className="h-3 w-3 text-purple-300 flex-shrink-0" />
                            <span
                                className={`text-white text-xs font-semibold tabular-nums transition-all duration-200 ${
                                    hidden ? 'blur-sm select-none' : ''
                                }`}
                            >
                                {walletBalance}
                            </span>
                            <button
                                onClick={() => setHidden(!hidden)}
                                className="ml-0.5 p-0.5 rounded-full hover:bg-white/10 transition-colors"
                                title={hidden ? 'Show balance' : 'Hide balance'}
                            >
                                {hidden
                                    ? <Eye     className="h-3 w-3 text-purple-300" />
                                    : <EyeOff  className="h-3 w-3 text-purple-300" />
                                }
                            </button>
                            <Link href={walletHref}>
                                <span className="text-purple-300 text-[10px] font-medium hover:text-white transition-colors px-1">
                                    Top up
                                </span>
                            </Link>
                        </div>
                    )}
                </div>

                {/* ── Carousel ─────────────────────────────────────── */}
                <div className="relative z-10 mt-4 pr-20 sm:pr-28 lg:pr-36">

                    {/* Tag */}
                    <div
                        className="transition-opacity duration-250 mb-1.5"
                        style={{ opacity: fading ? 0 : 1 }}
                    >
                        <span className="text-[10px] sm:text-xs font-bold text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded-full tracking-wide uppercase">
                            {current.tag}
                        </span>
                    </div>

                    {/* Fixed-height text block — prevents banner height shifting */}
                    <div className="h-[4.5rem] sm:h-[5.5rem] lg:h-[6rem] relative overflow-hidden">
                        {SLIDES.map((s, i) => (
                            <div
                                key={i}
                                className="absolute inset-0 transition-opacity duration-250"
                                style={{ opacity: i === slide && !fading ? 1 : 0 }}
                            >
                                <h1 className="text-lg sm:text-2xl lg:text-3xl font-bold text-white leading-snug line-clamp-2">
                                    {s.title}
                                </h1>
                                <p className="text-[11px] sm:text-sm lg:text-base text-gray-400 mt-0.5 line-clamp-1">
                                    {s.subtitle}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Dots — right under the text */}
                    <div className="flex gap-1.5 mt-2 mb-3">
                        {SLIDES.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => advance(i)}
                                aria-label={`Slide ${i + 1}`}
                                className={`rounded-full transition-all duration-300 ${
                                    i === slide
                                        ? 'w-5 h-1.5 bg-white'
                                        : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'
                                }`}
                            />
                        ))}
                    </div>

                    {/* CTA — deep-links to the slide's destination */}
                    {current.href ? (
                        <Link href={current.href}>
                            <Button className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-5 rounded-full shadow-lg hover:shadow-xl transition-all text-xs h-8">
                                {current.cta}
                            </Button>
                        </Link>
                    ) : (
                        <Button
                            onClick={onSubscribe}
                            className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-5 rounded-full shadow-lg hover:shadow-xl transition-all text-xs h-8"
                        >
                            {current.cta}
                        </Button>
                    )}
                </div>

            </CardContent>
        </Card>
    );
}