'use client';

// components/dashboard/widgets/SectorsGrid.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Tab-switching explorer card.
// Currently active tab: "Exam Categories" (populated from props.sectors).
// Other tabs are stubs — extend by adding entries to TABS and providing data.
//
// Each tab's item list scrolls horizontally with left/right arrow buttons.
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState, useCallback, useEffect } from 'react';
import {
    BookOpen, GraduationCap, Layers, Monitor,
    ChevronLeft, ChevronRight, ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { DashboardSector } from '@/lib/services/dashboard.service';
import Link from 'next/link';

// ─── Colour palette for item icons ───────────────────────────────────────────

const COLOURS = [
    { from: '#3b82f6', to: '#2563eb' }, // blue
    { from: '#8b5cf6', to: '#7c3aed' }, // violet
    { from: '#10b981', to: '#059669' }, // emerald
    { from: '#f59e0b', to: '#d97706' }, // amber
    { from: '#f43f5e', to: '#e11d48' }, // rose
    { from: '#06b6d4', to: '#0891b2' }, // cyan
    { from: '#6366f1', to: '#4f46e5' }, // indigo
    { from: '#ec4899', to: '#db2777' }, // pink
];

// ─── Tab definitions ──────────────────────────────────────────────────────────
// To add a new tab:
//   1. Add an entry to TABS with a unique `id`, label, icon, `browseHref`, and `itemHref`.
//   2. Pass data for that tab via props (add a new prop below).
//   3. Map the prop data in the `tabItems` object inside the component.

const TABS = [
    {
        id:        'exams',
        label:     'Exam Categories',
        icon:      BookOpen,
        browseHref: '/dashboard/exams',
        itemHref:  (id: string) => `/dashboard/exams/${id}`,
    },
    {
        id:        'courses',
        label:     'Courses',
        icon:      GraduationCap,
        browseHref: '/dashboard/courses',
        itemHref:  (id: string) => `/dashboard/courses/${id}`,
    },
    {
        id:        'services',
        label:     'Services',
        icon:      Layers,
        browseHref: '/dashboard/services',
        itemHref:  (id: string) => `/dashboard/services/${id}`,
    },
    {
        id:        'simulators',
        label:     'Simulators',
        icon:      Monitor,
        browseHref: '/dashboard/simulator',
        itemHref:  (id: string) => `/dashboard/simulator/${id}`,
    },
] as const;

type TabId = (typeof TABS)[number]['id'];

// ─── Generic item shape ───────────────────────────────────────────────────────

interface TabItem {
    id:   string;
    name: string;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
    sectors: DashboardSector[];
    // Future tabs — add props here as you build them out:
    // courses?:    TabItem[];
    // services?:   TabItem[];
    // simulators?: TabItem[];
}

// ─── Single scrollable item strip ────────────────────────────────────────────

function ItemStrip({
    items,
    colourOffset = 0,
    itemHref,
}: {
    items:       TabItem[];
    colourOffset?: number;
    itemHref:    (id: string) => string;
}) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canLeft,  setCanLeft]  = useState(false);
    const [canRight, setCanRight] = useState(false);

    const checkScroll = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setCanLeft(el.scrollLeft > 4);
        setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }, []);

    useEffect(() => {
        checkScroll();
        const el = scrollRef.current;
        el?.addEventListener('scroll', checkScroll, { passive: true });
        window.addEventListener('resize', checkScroll);
        return () => {
            el?.removeEventListener('scroll', checkScroll);
            window.removeEventListener('resize', checkScroll);
        };
    }, [checkScroll, items]);

    const slide = (dir: 'left' | 'right') => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollBy({ left: dir === 'right' ? 220 : -220, behavior: 'smooth' });
    };

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
                <BookOpen className="h-8 w-8 text-slate-200" />
                <p className="text-sm">Nothing here yet.</p>
            </div>
        );
    }

    return (
        <div className="relative group/strip">
            {/* Left arrow */}
            <button
                onClick={() => slide('left')}
                aria-label="Scroll left"
                className={`
                    absolute left-0 top-1/2 -translate-y-1/2 z-10
                    w-7 h-7 rounded-full bg-white border border-slate-200 shadow-md
                    flex items-center justify-center
                    transition-all duration-200
                    ${canLeft
                        ? 'opacity-100 hover:bg-slate-50 hover:scale-110'
                        : 'opacity-0 pointer-events-none'}
                `}
            >
                <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>

            {/* Scrollable track */}
            <div
                ref={scrollRef}
                className="flex gap-3 overflow-x-auto scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>

                {items.map((item, i) => {
                    const c = COLOURS[(i + colourOffset) % COLOURS.length];
                    return (
                        <Link
                            key={item.id}
                            href={itemHref(item.id)}
                            className="
                                group flex-shrink-0 flex flex-col items-center gap-2
                                w-[100px] p-3 rounded-xl
                                border border-slate-100 hover:border-transparent
                                hover:shadow-md bg-white
                                transition-all duration-200
                            "
                        >
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform"
                                style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
                            >
                                <BookOpen className="h-5 w-5 text-white" />
                            </div>
                            <p className="text-[11px] font-medium text-slate-600 text-center leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors w-full">
                                {item.name}
                            </p>
                        </Link>
                    );
                })}

                {/* trailing spacer so last card isn't clipped by arrow */}
                <div className="flex-shrink-0 w-2" />
            </div>

            {/* Right arrow */}
            <button
                onClick={() => slide('right')}
                aria-label="Scroll right"
                className={`
                    absolute right-0 top-1/2 -translate-y-1/2 z-10
                    w-7 h-7 rounded-full bg-white border border-slate-200 shadow-md
                    flex items-center justify-center
                    transition-all duration-200
                    ${canRight
                        ? 'opacity-100 hover:bg-slate-50 hover:scale-110'
                        : 'opacity-0 pointer-events-none'}
                `}
            >
                <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
        </div>
    );
}

// ─── Empty / coming-soon state ────────────────────────────────────────────────

function ComingSoon({ label }: { label: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <Monitor className="h-5 w-5 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">{label} coming soon</p>
            <p className="text-xs text-slate-400">Check back later.</p>
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SectorsGrid({ sectors }: Props) {
    const [activeTab, setActiveTab] = useState<TabId>('exams');

    // Map tab id → items + whether data is available
    // When you add new tabs, populate this object from props.
    const tabItems: Record<TabId, TabItem[] | null> = {
        exams:      sectors,
        courses:    null,   // replace with props.courses when available
        services:   null,   // replace with props.services when available
        simulators: null,   // replace with props.simulators when available
    };

    const activeTabDef = TABS.find((t) => t.id === activeTab)!;
    const items        = tabItems[activeTab];

    return (
        <Card className="border border-slate-200 shadow-sm">
            {/* ── Tab bar ─────────────────────────────────────────────────── */}
            <div className="flex items-center justify-between border-b border-slate-100 px-4 pt-3 pb-0 gap-2 overflow-x-auto"
                 style={{ scrollbarWidth: 'none' }}>

                {/* Tabs */}
                <div className="flex gap-1 flex-shrink-0">
                    {TABS.map(({ id, label, icon: Icon }) => {
                        const active = id === activeTab;
                        return (
                            <button
                                key={id}
                                onClick={() => setActiveTab(id)}
                                className={`
                                    flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg
                                    border-b-2 transition-all duration-150 whitespace-nowrap
                                    ${active
                                        ? 'border-blue-500 text-blue-600 bg-blue-50/60'
                                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}
                                `}
                            >
                                <Icon className={`h-3.5 w-3.5 ${active ? 'text-blue-500' : 'text-slate-400'}`} />
                                {label}
                                {/* Item count badge */}
                                {tabItems[id] !== null && (
                                    <span className={`
                                        text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none
                                        ${active ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500'}
                                    `}>
                                        {tabItems[id]!.length}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Browse all link — right-aligned, tracks active tab */}
                <Link
                    href={activeTabDef.browseHref}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors flex-shrink-0 pb-2"
                >
                    Browse all <ArrowRight className="h-3 w-3" />
                </Link>
            </div>

            {/* ── Tab content ─────────────────────────────────────────────── */}
            <CardContent className="pt-4 pb-4 px-4">
                {items !== null ? (
                    <ItemStrip
                        key={activeTab}                // re-mount on tab switch to reset scroll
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