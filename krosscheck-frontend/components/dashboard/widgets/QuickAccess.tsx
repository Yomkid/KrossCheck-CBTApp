'use client';

// components/dashboard/widgets/QuickAccess.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Horizontally scrollable quick-action pill strip.
// To add a new action: add an entry to ACTIONS below.
// ─────────────────────────────────────────────────────────────────────────────

import Link from 'next/link';
import { BookOpen, FileText, Play, FolderOpen, Book, Search, BookCheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// ─── Action definitions ───────────────────────────────────────────────────────
// Each entry produces one pill. Set `href` to make it a link, leave undefined
// for future actions that aren't wired yet.
// `badge: true` adds the animated red dot (used for time-sensitive items).

interface Action {
    id:       string;
    label:    string;
    href?:    string;
    icon?:    React.ElementType;   // lucide icon — used when no imgSrc
    imgSrc?:  string;              // optional image icon (e.g. JAMB logo)
    imgAlt?:  string;
    badge?:   boolean;
    colour:   string;              // Tailwind bg + text classes for the pill
}

const ACTIONS: Action[] = [
    {
        id:      'jamb',
        label:   'Buy JAMB Pin',
        href:    '/dashboard/services',
        imgSrc:  '/assets/img/services/jamb.png',
        imgAlt:  'JAMB',
        badge:   true,
        colour:  'bg-gradient-to-r from-red-50 to-orange-50 text-red-600 hover:from-red-100 hover:to-orange-100',
    },
    {
        id:      'exams',
        label:   'Exams',
        href:    '/dashboard/sectors',
        icon:    BookOpen,
        colour:  'bg-blue-50 text-blue-600 hover:bg-blue-100',
    },
    {
        id:      'past-questions',
        label:   'Past Questions',
        icon:    FileText,
        colour:  'bg-green-50 text-green-600 hover:bg-green-100',
    },
    {
        id:      'tutorials',
        label:   'Tutorial Videos',
        icon:    Play,
        colour:  'bg-purple-50 text-purple-600 hover:bg-purple-100',
    },
    {
        id:      'project-materials',
        label:   'Project Materials',
        icon:    FolderOpen,
        colour:  'bg-orange-50 text-orange-600 hover:bg-orange-100',
    },
    {
        id:      'novels',
        label:   'Novels',
        icon:    Book,
        colour:  'bg-red-50 text-red-600 hover:bg-red-100',
    },
    {
        id:      'research',
        label:   'Research Papers',
        icon:    Search,
        colour:  'bg-teal-50 text-teal-600 hover:bg-teal-100',
    },
    {
        id:      'notes',
        label:   'Notes',
        icon:    BookCheckIcon,
        colour:  'bg-gray-50 text-gray-600 hover:bg-gray-100',
    },
];

// ─── Single pill ──────────────────────────────────────────────────────────────

function Pill({ action }: { action: Action }) {
    const inner = (
        <Button
            variant="ghost"
            className={`
                relative flex items-center gap-2 text-xs sm:text-sm
                whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer
                ${action.colour}
            `}
        >
            {/* Animated badge dot */}
            {action.badge && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
            )}

            {/* Icon — image or lucide */}
            {action.imgSrc ? (
                <span className="h-4 w-4 relative flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={action.imgSrc}
                        alt={action.imgAlt ?? action.label}
                        className="h-full w-full object-contain"
                        onError={(e) => {
                            const img = e.currentTarget;
                            img.style.display = 'none';
                            const fallback = img.nextElementSibling as HTMLElement | null;
                            if (fallback) fallback.style.display = 'flex';
                        }}
                    />
                    {/* Fallback if image fails */}
                    <span className="h-4 w-4 bg-red-600 text-white text-[9px] font-bold items-center justify-center rounded hidden">
                        {action.imgAlt?.slice(0, 4)}
                    </span>
                </span>
            ) : action.icon ? (
                <action.icon className="h-4 w-4 flex-shrink-0" />
            ) : null}

            {action.label}
        </Button>
    );

    if (action.href) {
        return <Link href={action.href}>{inner}</Link>;
    }

    return inner;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function QuickAccess() {
    return (
        <Card className="w-full border-0 shadow-sm">
            <CardContent className="p-3">
                <div
                    className="flex gap-1 overflow-x-auto"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                    {ACTIONS.map((action) => (
                        <Pill key={action.id} action={action} />
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}