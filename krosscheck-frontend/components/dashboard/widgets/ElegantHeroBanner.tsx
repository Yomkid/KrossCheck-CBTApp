'use client';

// components/dashboard/widgets/ElegantHeroBanner.tsx

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

const SLIDES = [
    {
        title:    'Ace JAMB, WAEC & NECO',
        subtitle: '60,000+ past questions with detailed explanations',
        cta:      'Start Practising',
        href:     '/dashboard/exams',
    },
    {
        title:    'Feel the Real Exam Pressure',
        subtitle: 'Timed CBT simulation that mirrors the actual JAMB environment',
        cta:      'Try Simulator',
        href:     '/dashboard/simulator',
    },
    {
        title:    'Built for Schools & Organisations',
        subtitle: 'Custom exams, student management and performance tracking',
        cta:      'Explore',
        href:     '/dashboard/sectors',
    },
    {
        title:    'Buy JAMB e-Pins Instantly',
        subtitle: 'Purchase pins and scratch cards right from your wallet',
        cta:      'Buy Now',
        href:     '/dashboard/services',
    },
];

interface Props {
    firstName?:     string;
    greeting?:      string;
    walletBalance?: string | null;
    walletHref?:    string;
    onSubscribe?:   () => void;
}

export default function ElegantHeroBanner({
    firstName,
    greeting      = 'Hello',
    walletBalance,
    walletHref    = '/dashboard/wallet',
    onSubscribe,
}: Props) {
    const [slide,  setSlide]  = useState(0);
    const [fading, setFading] = useState(false);
    const [hidden, setHidden] = useState(false);

    const advance = (next: number) => {
        setFading(true);
        setTimeout(() => { setSlide(next); setFading(false); }, 220);
    };

    useEffect(() => {
        const t = setInterval(() => advance((slide + 1) % SLIDES.length), 5000);
        return () => clearInterval(t);
    }, [slide]);

    const current = SLIDES[slide];

    return (
        <Card className="w-full bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 border-0 shadow-lg overflow-hidden">
            <CardContent className="p-4 sm:p-5 relative">

                {/* Decorative circle — smaller, tucked to the right */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center pointer-events-none select-none">
                    <div className="w-12 h-12 bg-purple-500/30 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                {/* Greeting row */}
                <div className="flex items-start justify-between relative z-10 mb-3">
                    <div>
                        <p className="text-purple-300 text-[10px] font-semibold tracking-[0.15em] uppercase leading-none mb-0.5">
                            {greeting}
                        </p>
                        {firstName && (
                            <>
                                <h2 className="text-white text-sm sm:text-base font-bold leading-tight">
                                    {firstName} 👋
                                </h2>
                                <div className="mt-1 h-px bg-gradient-to-r from-purple-400 via-purple-300/60 to-transparent" />
                            </>
                        )}
                    </div>

                    {/* Wallet pill */}
                    {walletBalance != null && (
                        <div className="flex items-center gap-1 bg-white/10 border border-white/15 rounded-full px-2.5 py-1 flex-shrink-0 ml-3">
                            <Wallet className="h-3 w-3 text-purple-300 flex-shrink-0" />
                            <span className={`text-white text-[11px] font-semibold tabular-nums transition-all ${hidden ? 'blur-sm select-none' : ''}`}>
                                {walletBalance}
                            </span>
                            <button onClick={() => setHidden(!hidden)} className="ml-0.5 hover:opacity-70 transition-opacity">
                                {hidden ? <Eye className="h-2.5 w-2.5 text-purple-300" /> : <EyeOff className="h-2.5 w-2.5 text-purple-300" />}
                            </button>
                        </div>
                    )}
                </div>

                {/* Carousel — fixed height, no tags, tight */}
                <div className="relative z-10 pr-24">

                    {/* Fixed height text container — short and locked */}
                    <div className="h-10 relative overflow-hidden">
                        {SLIDES.map((s, i) => (
                            <div
                                key={i}
                                className="absolute inset-0 transition-opacity duration-200"
                                style={{ opacity: i === slide && !fading ? 1 : 0 }}
                            >
                                {/* <p className="text-xl md:text-xl font-bold text-white leading-tight truncate"> */}
                                <p className="text-xl md:text-xl font-bold text-white leading-tight">
                                    {s.title}
                                </p>
                                <p className="text-sm sm:text-sm text-gray-400 leading-tight mt-0.3">
                                    {s.subtitle}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Dots immediately under text — no gap */}
                    <div className="flex gap-1 mt-2">
                        {SLIDES.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => advance(i)}
                                aria-label={`Slide ${i + 1}`}
                                className={`rounded-full transition-all duration-300 ${
                                    i === slide
                                        ? 'w-4 h-1 bg-white'
                                        : 'w-1 h-1 bg-white/30 hover:bg-white/60'
                                }`}
                            />
                        ))}
                    </div>

                    {/* CTA */}
                    <div className="mt-3">
                        {current.href ? (
                            <Link href={current.href}>
                                <Button className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-4 rounded-full text-xs h-7 shadow-md">
                                    {current.cta}
                                </Button>
                            </Link>
                        ) : (
                            <Button
                                onClick={onSubscribe}
                                className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-4 rounded-full text-xs h-7 shadow-md"
                            >
                                {current.cta}
                            </Button>
                        )}
                    </div>
                </div>

            </CardContent>
        </Card>
    );
}