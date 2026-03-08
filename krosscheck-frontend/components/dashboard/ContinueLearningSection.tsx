'use client';

import { useEffect, useState } from 'react';
import { DashboardService } from '@/lib/services/dashboard.service';
import { ContinueLearningItem } from '@/types/dashboard.types';
import { BookOpenCheck, PlayCircle, Target, ArrowRight, ChevronRight, Loader2 } from 'lucide-react';
import Link from 'next/link';

// ── Type config ───────────────────────────────────────────────
const TYPE_CONFIG: Record<string, { label: string; accent: string; bg: string; iconColor: string }> = {
  EXAM:       { label: 'Simulator',  accent: 'bg-blue-500',    bg: 'bg-blue-50',    iconColor: 'text-blue-600'    },
  PRACTICE:   { label: 'Practice',   accent: 'bg-emerald-500', bg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
  VIDEO:      { label: 'eLearning',  accent: 'bg-violet-500',  bg: 'bg-violet-50',  iconColor: 'text-violet-600'  },
  CROSSCHECK: { label: 'Crosscheck', accent: 'bg-orange-500',  bg: 'bg-orange-50',  iconColor: 'text-orange-600'  },
};

const DEFAULT: typeof TYPE_CONFIG[string] = {
  label: 'Activity', accent: 'bg-slate-400', bg: 'bg-slate-50', iconColor: 'text-slate-500',
};

const TYPE_ICON: Record<string, any> = {
  EXAM:       Target,
  PRACTICE:   BookOpenCheck,
  VIDEO:      PlayCircle,
  CROSSCHECK: Target,
};

// ── Row ───────────────────────────────────────────────────────
function ActivityRow({ item }: { item: ContinueLearningItem }) {
  const cfg  = TYPE_CONFIG[item.type] ?? DEFAULT;
  const Icon = TYPE_ICON[item.type] ?? BookOpenCheck;

  return (
    <div className="group relative flex items-center bg-white border border-slate-100
      hover:border-slate-300 hover:shadow-sm transition-all duration-150 overflow-hidden">

      {/* Left accent */}
      <div className={`flex-shrink-0 w-1 self-stretch ${cfg.accent}`} />

      {/* Icon */}
      <div className={`flex-shrink-0 m-3 w-8 h-8 flex items-center justify-center ${cfg.bg}`}>
        <Icon className={`h-4 w-4 ${cfg.iconColor}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 py-3 pr-3">
        {/* Type badge + time */}
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-[10px] font-bold uppercase tracking-wide ${cfg.iconColor}`}>
            {cfg.label}
          </span>
          <span className="text-slate-200 text-[10px]">·</span>
          <span className="text-[10px] text-slate-400">{item.lastAccessed}</span>
        </div>

        {/* Title */}
        <p className="text-[13px] font-semibold text-slate-800 truncate leading-tight mb-2">
          {item.title}
        </p>

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${cfg.accent}`}
              style={{ width: `${item.progress}%` }}
            />
          </div>
          <span className="flex-shrink-0 text-[10px] font-bold font-mono text-slate-500">
            {item.progress}%
          </span>
        </div>
      </div>

      {/* Resume button */}
      <Link
        href={item.route}
        className={`flex-shrink-0 mr-3 flex items-center gap-1 px-3 py-1.5
          ${cfg.bg} ${cfg.iconColor} text-[11px] font-bold
          border border-transparent hover:border-current transition-all`}
      >
        Resume
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────
function RowSkeleton() {
  return (
    <div className="flex items-center bg-white border border-slate-100 overflow-hidden">
      <div className="w-1 self-stretch bg-slate-200" />
      <div className="m-3 w-8 h-8 bg-slate-100 animate-pulse flex-shrink-0" />
      <div className="flex-1 py-3 pr-3 space-y-2">
        <div className="h-2.5 w-16 bg-slate-100 animate-pulse rounded" />
        <div className="h-3.5 w-48 bg-slate-100 animate-pulse rounded" />
        <div className="h-1 w-full bg-slate-100 animate-pulse rounded" />
      </div>
      <div className="mr-3 h-7 w-16 bg-slate-100 animate-pulse flex-shrink-0" />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function ContinueLearningSection() {
  const [items,   setItems]   = useState<ContinueLearningItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await DashboardService.getContinueLearning();
        setItems(data || []);
      } catch {
        setItems([
          { id: '1', title: 'JAMB CBT Simulation - Physics',     type: 'EXAM',       progress: 65, lastAccessed: '2 hours ago', route: '/dashboard/simulator/physics'      },
          { id: '2', title: 'WAEC Mathematics Practice',          type: 'PRACTICE',   progress: 40, lastAccessed: 'Yesterday',   route: '/dashboard/practice/mathematics'   },
          { id: '3', title: 'Introduction to Organic Chemistry',  type: 'VIDEO',      progress: 20, lastAccessed: '3 days ago',  route: '/dashboard/tutorials/chemistry'    },
          { id: '4', title: 'English Language Crosscheck',        type: 'CROSSCHECK', progress: 88, lastAccessed: '1 week ago',  route: '/dashboard/crosscheck/english'     },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div
      className="mb-6"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* Section header */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[13px] font-bold uppercase tracking-wider text-slate-400">
          Continue Learning
        </h2>
        <Link
          href="/dashboard/activities"
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-400
            hover:text-slate-700 transition-colors"
        >
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      {/* List */}
      <div className="space-y-1">
        {loading
          ? [...Array(3)].map((_, i) => <RowSkeleton key={i} />)
          : items.length === 0
          ? (
            <div className="bg-white border border-slate-100 px-4 py-8 text-center">
              <p className="text-[13px] text-slate-400 mb-3">Nothing in progress yet</p>
              <Link
                href="/dashboard/exams"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900
                  text-white text-[12px] font-bold hover:bg-slate-700 transition-colors"
              >
                Start Learning <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )
          : items.map(item => <ActivityRow key={item.id} item={item} />)
        }
      </div>

      {/* Legend */}
      {!loading && items.length > 0 && (
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          {Object.entries(TYPE_CONFIG).map(([, cfg]) => (
            <div key={cfg.label} className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${cfg.accent}`} />
              <span className="text-[10px] text-slate-400">{cfg.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}