'use client';

// components/dashboard/widgets/SectorsGrid.tsx

import { useRef, useState, useCallback, useEffect } from 'react';
import {
    BookOpen, GraduationCap, Layers, Monitor,
    ChevronLeft, ChevronRight, ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { DashboardSector } from '@/lib/services/dashboard.service';
import Link from 'next/link';

// ─── Gradient fallback palette ────────────────────────────────────────────────

const GRADIENTS = [
    { from: '#3b82f6', to: '#2563eb' },
    { from: '#8b5cf6', to: '#7c3aed' },
    { from: '#10b981', to: '#059669' },
    { from: '#f59e0b', to: '#d97706' },
    { from: '#f43f5e', to: '#e11d48' },
    { from: '#06b6d4', to: '#0891b2' },
    { from: '#6366f1', to: '#4f46e5' },
    { from: '#ec4899', to: '#db2777' },
];

// ─── Tab registry ─────────────────────────────────────────────────────────────
// To add a tab: add entry here, add prop to Props, map in tabItems below.

const TABS = [
    {
        id:         'exams'      as const,
        label:      'Exam Categories',
        icon:       BookOpen,
        browseHref: '/dashboard/sectors',
        itemHref:   (id: string) => `/dashboard/sectors/${id}`,
    },
    {
        id:         'courses'    as const,
        label:      'Courses',
        icon:       GraduationCap,
        browseHref: '/dashboard/courses',
        itemHref:   (id: string) => `/dashboard/courses/${id}`,
    },
    {
        id:         'services'   as const,
        label:      'Services',
        icon:       Layers,
        browseHref: '/dashboard/services',
        itemHref:   (id: string) => `/dashboard/services/${id}`,
    },
    {
        id:         'simulators' as const,
        label:      'Simulators',
        icon:       Monitor,
        browseHref: '/dashboard/simulator',
        itemHref:   (id: string) => `/dashboard/simulator/${id}`,
    },
];

type TabId = (typeof TABS)[number]['id'];

interface TabItem {
    id:       string;
    name:     string;
    imageUrl: string | null;
}

interface Props {
    sectors: DashboardSector[];
    // Add future tabs here, e.g.:
    // courses?:    TabItem[];
    // services?:   TabItem[];
    // simulators?: TabItem[];
}

// ─── Sector icon — image with gradient fallback ───────────────────────────────

function SectorIcon({ imageUrl, name, gradient }: {
    imageUrl: string | null;
    name:     string;
    gradient: { from: string; to: string };
}) {
    const [errored, setErrored] = useState(false);

    // Reset errored state if imageUrl changes
    useEffect(() => { setErrored(false); }, [imageUrl]);

    if (imageUrl && !errored) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={imageUrl}
                alt={name}
                onError={() => setErrored(true)}
                className="w-full h-full object-cover"
            />
        );
    }

    // Fallback: gradient + icon
    return (
        <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${gradient.from}, ${gradient.to})` }}
        >
            <BookOpen className="h-5 w-5 text-white" />
        </div>
    );
}

// ─── Scrollable item strip ────────────────────────────────────────────────────

function ItemStrip({
    items,
    colourOffset = 0,
    itemHref,
}: {
    items:          TabItem[];
    colourOffset?:  number;
    itemHref:       (id: string) => string;
}) {
    const scrollRef             = useRef<HTMLDivElement>(null);
    const [canLeft,  setCanLeft]  = useState(false);
    const [canRight, setCanRight] = useState(false);

    const checkScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setCanLeft(el.scrollLeft > 4);
        setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
        // Small delay so the DOM has rendered before we measure
        const t = setTimeout(checkScroll, 60);
        const el = scrollRef.current;
        el?.addEventListener('scroll', checkScroll, { passive: true });
        window.addEventListener('resize', checkScroll);
        return () => {
            clearTimeout(t);
            el?.removeEventListener('scroll', checkScroll);
            window.removeEventListener('resize', checkScroll);
        };
    }, [checkScroll, items]);

    const slide = (dir: 'left' | 'right') => {
        scrollRef.current?.scrollBy({ left: dir === 'right' ? 240 : -240, behavior: 'smooth' });
    };

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
                <BookOpen className="h-8 w-8 text-slate-200" />
                <p className="text-sm text-slate-400">Nothing here yet.</p>
            </div>
        );
    }

    return (
        <div className="relative">
            {/* Left arrow */}
            <button
                onClick={() => slide('left')}
                aria-label="Scroll left"
                className={[
                    'absolute left-0 top-1/2 -translate-y-1/2 z-10',
                    'w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm',
                    'flex items-center justify-center transition-all duration-200',
                    canLeft ? 'opacity-100 hover:scale-110' : 'opacity-0 pointer-events-none',
                ].join(' ')}
            >
                <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>

            {/* Scrollable track */}
            <div
                ref={scrollRef}
                className="flex gap-3 overflow-x-auto px-1 py-1"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {items.map((item, i) => {
                    const g = GRADIENTS[(i + colourOffset) % GRADIENTS.length];
                    return (
                        <Link
                            key={item.id}
                            href={itemHref(item.id)}
                            className={[
                                'group flex-shrink-0 flex flex-col items-center gap-2',
                                'w-[96px] py-3 px-2 rounded-xl',
                                'border border-slate-100 hover:border-blue-100',
                                'bg-white hover:bg-blue-50/40',
                                'transition-all duration-200',
                            ].join(' ')}
                        >
                            <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform">
                                <SectorIcon
                                    imageUrl={item.imageUrl}
                                    name={item.name}
                                    gradient={g}
                                />
                            </div>
                            <p className="text-[11px] font-medium text-slate-600 text-center leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors w-full">
                                {item.name}
                            </p>
                        </Link>
                    );
                })}
                <div className="flex-shrink-0 w-4" />
            </div>

            {/* Right arrow */}
            <button
                onClick={() => slide('right')}
                aria-label="Scroll right"
                className={[
                    'absolute right-0 top-1/2 -translate-y-1/2 z-10',
                    'w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm',
                    'flex items-center justify-center transition-all duration-200',
                    canRight ? 'opacity-100 hover:scale-110' : 'opacity-0 pointer-events-none',
                ].join(' ')}
            >
                <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
        </div>
    );
}

// ─── Coming soon ──────────────────────────────────────────────────────────────

function ComingSoon({ label }: { label: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-10 gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Monitor className="h-5 w-5 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">{label} coming soon</p>
            <p className="text-xs text-slate-400">Check back later.</p>
        </div>
    );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function SectorsGrid({ sectors }: Props) {
    const [activeTab, setActiveTab] = useState<TabId>('exams');

    const tabItems: Record<TabId, TabItem[] | null> = {
        exams:      sectors,   // populated from props
        courses:    null,      // wire up when ready
        services:   null,
        simulators: null,
    };

    const activeTabDef = TABS.find((t) => t.id === activeTab)!;
    const items        = tabItems[activeTab];

    return (
        <Card className="border border-slate-100 shadow-none">
            {/* Tab bar */}
            <div
                className="flex items-center justify-between border-b border-slate-100 px-4 pt-3 pb-0 gap-2 overflow-x-auto"
                style={{ scrollbarWidth: 'none' }}
            >
                <div className="flex gap-0.5 flex-shrink-0">
                    {TABS.map(({ id, label, icon: Icon }) => {
                        const active = id === activeTab;
                        const count  = tabItems[id]?.length;
                        return (
                            <button
                                key={id}
                                onClick={() => setActiveTab(id)}
                                className={[
                                    'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg',
                                    'border-b-2 transition-all duration-150 whitespace-nowrap',
                                    active
                                        ? 'border-blue-500 text-blue-600 bg-blue-50/60'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50',
                                ].join(' ')}
                            >
                                <Icon className={`h-3.5 w-3.5 ${active ? 'text-blue-500' : 'text-slate-400'}`} />
                                {label}
                                {count !== undefined && (
                                    <span className={[
                                        'text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none',
                                        active ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500',
                                    ].join(' ')}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <Link
                    href={activeTabDef.browseHref}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors flex-shrink-0 pb-2"
                >
                    Browse all <ArrowRight className="h-3 w-3" />
                </Link>
            </div>

            {/* Content */}
            <CardContent className="pt-4 pb-4 px-4">
                {items !== null ? (
                    <ItemStrip
                        key={activeTab}
                        items={items}
                        itemHref={activeTabDef.itemHref}
                    />
                ) : (
                    <ComingSoon label={activeTabDef.label} />
                )}
            </CardContent>
        </Card>
    );
}