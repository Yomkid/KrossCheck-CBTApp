'use client';

import { useEffect, useState } from 'react';
import { DashboardService } from '@/lib/services/dashboard.service';
import { UserProgress } from '@/types/dashboard.types';
import { Trophy, Star, Zap } from 'lucide-react';

// ── Doughnut ──────────────────────────────────────────────────
function Doughnut({ pct, level }: { pct: number; level: number }) {
  const size   = 72;
  const stroke = 7;
  const r      = (size - stroke) / 2;
  const circ   = 2 * Math.PI * r;
  const dash   = (pct / 100) * circ;

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Track */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="#f1f5f9" strokeWidth={stroke}
        />
        {/* Fill */}
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{ transition: 'stroke-dasharray 0.7s ease' }}
        />
      </svg>
      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Trophy className="h-3 w-3 text-amber-500 mb-0.5" />
        <span className="text-[11px] font-bold font-mono text-amber-800 leading-none">
          Lv.{level}
        </span>
      </div>
    </div>
  );
}

export default function UserProgressTracker() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await DashboardService.getProgress();
        setProgress(data);
      } catch {
        setProgress({
          level: 3, levelName: 'Scholar', xp: 740, xpToNextLevel: 1000,
          badges: ['Speedster', '90%+ Scorer', 'Consistent'],
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return (
    <div className="bg-white border border-slate-100 p-4 mb-6 space-y-3">
      <div className="flex gap-4">
        <div className="w-[72px] h-[72px] rounded-full bg-slate-100 animate-pulse flex-shrink-0" />
        <div className="flex-1 space-y-2 py-1">
          <div className="h-3 w-20 bg-slate-100 animate-pulse rounded" />
          <div className="h-2 w-full bg-slate-100 animate-pulse rounded" />
          <div className="h-2 w-24 bg-slate-100 animate-pulse rounded" />
        </div>
      </div>
    </div>
  );

  if (!progress) return null;

  const pct       = Math.min(100, Math.round((progress.xp / progress.xpToNextLevel) * 100));
  const remaining = progress.xpToNextLevel - progress.xp;

  return (
    <div
      className="bg-white border border-slate-100 overflow-hidden mb-6"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Top: doughnut + xp info ── */}
      <div className="flex items-center gap-4 px-4 py-4 border-b border-slate-100 bg-amber-50">
        <Doughnut pct={pct} level={progress.level} />

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className="text-[15px] font-bold text-amber-900">{progress.levelName}</span>
          </div>

          {/* Thin bar (secondary indicator) */}
          <div className="h-1.5 bg-amber-100 rounded-full overflow-hidden mb-1.5">
            <div
              className="h-full bg-amber-400 rounded-full transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[10px] text-amber-700/70 font-mono">
              {progress.xp.toLocaleString()} / {progress.xpToNextLevel.toLocaleString()} XP
            </span>
            <span className="text-[10px] font-bold font-mono text-amber-700">{pct}%</span>
          </div>

          <p className="text-[10px] text-amber-600/60 mt-0.5">
            {remaining.toLocaleString()} XP to next level
          </p>
        </div>
      </div>

      {/* ── Badges ── */}
      {progress.badges?.length > 0 && (
        <div className="px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Star className="h-3 w-3 text-violet-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Badges</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {progress.badges.map((badge, i) => (
              <span key={i}
                className="flex items-center gap-1 px-2 py-1 bg-violet-50 text-violet-700
                  text-[11px] font-semibold border border-violet-100">
                <Zap className="h-2.5 w-2.5" />
                {badge}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}