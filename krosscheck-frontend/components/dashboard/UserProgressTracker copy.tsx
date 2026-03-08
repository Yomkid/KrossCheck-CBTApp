'use client';

import { useEffect, useState } from 'react';
import { DashboardService } from '@/lib/services/dashboard.service';
import { UserProgress } from '@/types/dashboard.types';
import { Trophy, Star, Zap } from 'lucide-react';

export default function UserProgressTracker() {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await DashboardService.getProgress();
        setProgress(data);
      } catch {
        setProgress({ level: 3, levelName: 'Scholar', xp: 740, xpToNextLevel: 1000, badges: ['Speedster', '90%+ Scorer', 'Consistent'] });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return (
    <div className="bg-white border border-slate-100 p-4 mb-6 space-y-3">
      <div className="h-3 w-24 bg-slate-100 animate-pulse rounded" />
      <div className="h-2 w-full bg-slate-100 animate-pulse rounded" />
      <div className="flex gap-2">
        {[...Array(3)].map((_, i) => <div key={i} className="h-6 w-20 bg-slate-100 animate-pulse rounded" />)}
      </div>
    </div>
  );

  if (!progress) return null;

  const pct = Math.min(100, Math.round((progress.xp / progress.xpToNextLevel) * 100));
  const remaining = progress.xpToNextLevel - progress.xp;

  return (
    <div
      className="bg-white border border-slate-100 overflow-hidden mb-6"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* ── Header bar ── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-amber-50">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600/70">Your Progress</p>
          <p className="text-[13px] font-bold text-amber-900 mt-0.5">{progress.levelName}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Trophy className="h-4 w-4 text-amber-500" />
          <span className="text-[13px] font-bold font-mono text-amber-800">Lv.{progress.level}</span>
        </div>
      </div>

      {/* ── XP bar ── */}
      <div className="px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold text-slate-500">XP Progress</span>
          <span className="text-[11px] font-bold font-mono text-slate-700">
            {progress.xp.toLocaleString()} / {progress.xpToNextLevel.toLocaleString()}
          </span>
        </div>

        {/* Track */}
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-400 rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-[10px] text-slate-400 mt-1.5 font-mono">
          {remaining.toLocaleString()} XP to next level · {pct}% there
        </p>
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
              <span
                key={i}
                className="flex items-center gap-1 px-2 py-1 bg-violet-50 text-violet-700
                  text-[11px] font-semibold border border-violet-100"
              >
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