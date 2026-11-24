
'use client';

// components/dashboard/widgets/ElegantHeroBanner.tsx

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

const SLIDES = [
    {
        title: 'Ace JAMB, WAEC & NECO',
        subtitle: '60,000+ past questions with detailed explanations',
        cta: 'Start Practising',
        href: '/dashboard/exams',
    },
    {
        title: 'Feel the Real Exam Pressure',
        subtitle: 'Timed CBT simulation that mirrors the actual JAMB environment',
        cta: 'Try Simulator',
        href: '/dashboard/simulator',
    },
    {
        title: 'Built for Schools & Organisations',
        subtitle: 'Custom exams, student management and performance tracking',
        cta: 'Explore',
        href: '/dashboard/sectors',
    },
    {
        title: 'Buy JAMB e-Pins Instantly',
        subtitle: 'Purchase pins and scratch cards right from your wallet',
        cta: 'Buy Now',
        href: '/dashboard/services',
    },
];

interface Props {
    firstName?: string;
    greeting?: string;
    walletBalance?: string | null;
    walletHref?: string;
    onSubscribe?: () => void;
}

export default function ElegantHeroBanner({
    firstName,
    greeting = 'Hello',
    walletBalance,
    walletHref = '/dashboard/wallet',
    onSubscribe,
}: Props) {
    const [slide, setSlide] = useState(0);
    const [fading, setFading] = useState(false);
    const [hidden, setHidden] = useState(false);

    const transitionTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Change slides without allowing overlapping transitions.
    const advance = useCallback((next: number) => {
        if (next === slide || transitionTimeout.current) return;

        setFading(true);

        transitionTimeout.current = setTimeout(() => {
            setSlide(next);
            setFading(false);
            transitionTimeout.current = null;
        }, 200);
    }, [slide]);

    // Automatically advance the carousel.
    useEffect(() => {
        const timer = setInterval(() => {
            setSlide(current => (current + 1) % SLIDES.length);
            setFading(false);
        }, 5000);

        return () => clearInterval(timer);
    }, []);

    // Clear pending transition when the component unmounts.
    useEffect(() => {
        return () => {
            if (transitionTimeout.current) {
                clearTimeout(transitionTimeout.current);
            }
        };
    }, []);

    const current = SLIDES[slide];

    return (
        <div className="w-full space-y-3">

            {/* User greeting — separate from the hero banner */}
            {firstName && (
                <div className="px-1">
                    <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                        {greeting}, {firstName}!
                    </h2>
                </div>
            )}

            {/* Promotional hero banner */}
            <Card className="relative w-full overflow-hidden border-0 bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 shadow-lg">
                <CardContent className="relative p-4 sm:p-5">

                    {/* Decorative circle */}
                    <div className="pointer-events-none absolute right-3 top-1/2 flex h-16 w-16 -translate-y-1/2 select-none items-center justify-center rounded-full bg-purple-500/20 sm:right-5 sm:h-20 sm:w-20">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-500/30 sm:h-12 sm:w-12">
                            <svg
                                className="h-5 w-5 text-white/70 sm:h-6 sm:w-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Wallet balance */}
                    {walletBalance != null && (
                        <div className="relative z-10 mb-3 flex justify-end">
                            <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">

                                <Wallet className="h-3 w-3 shrink-0 text-purple-300" />

                                <Link
                                    href={walletHref}
                                    className={`text-[11px] font-semibold tabular-nums text-white transition-all ${
                                        hidden ? 'blur-sm select-none' : ''
                                    }`}
                                >
                                    {walletBalance}
                                </Link>

                                <button
                                    type="button"
                                    onClick={() => setHidden(value => !value)}
                                    aria-label={
                                        hidden
                                            ? 'Show wallet balance'
                                            : 'Hide wallet balance'
                                    }
                                    className="ml-0.5 rounded-full hover:opacity-70 transition-opacity"
                                >
                                    {hidden ? (
                                        <Eye className="h-3 w-3 text-purple-300" />
                                    ) : (
                                        <EyeOff className="h-3 w-3 text-purple-300" />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Carousel — only one slide is rendered at a time */}
                    <div className="relative z-10 pr-20 sm:pr-24">

                        {/* Slide content */}
                        <div
                            className={`transition-opacity duration-200 ${
                                fading ? 'opacity-0' : 'opacity-100'
                            }`}
                        >
                            <div className="min-h-[62px]">
                                <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">
                                    {current.title}
                                </h3>

                                <p className="mt-1 text-xs leading-relaxed text-gray-300 sm:text-sm">
                                    {current.subtitle}
                                </p>
                            </div>

                            {/* Slide indicators */}
                            <div className="mt-3 flex items-center gap-1.5">
                                {SLIDES.map((_, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => advance(index)}
                                        aria-label={`Go to slide ${index + 1}`}
                                        aria-current={slide === index ? 'true' : undefined}
                                        className={`h-1 rounded-full transition-all duration-300 ${
                                            slide === index
                                                ? 'w-5 bg-white'
                                                : 'w-1.5 bg-white/30 hover:bg-white/70'
                                        }`}
                                    />
                                ))}
                            </div>

                            {/* Call to action */}
                            <div className="mt-3">
                                {current.href ? (
                                    <Link href={current.href}>
                                        <Button
                                            size="sm"
                                            className="h-8 rounded-full bg-white px-4 text-xs font-semibold text-gray-900 shadow-md hover:bg-gray-100"
                                        >
                                            {current.cta}
                                        </Button>
                                    </Link>
                                ) : (
                                    <Button
                                        size="sm"
                                        onClick={onSubscribe}
                                        className="h-8 rounded-full bg-white px-4 text-xs font-semibold text-gray-900 shadow-md hover:bg-gray-100"
                                    >
                                        {current.cta}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
