'use client';

import React from 'react';
import {
  Users, FileText, Clock, TrendingUp, Target, BarChart3,
  Award, ArrowUp, ArrowDown, Minus, RefreshCw, CheckCircle2
} from 'lucide-react';
import {
  SectorAnalytics,
  ExamStat
} from '@/types/analytics';

interface AnalyticsDashboardProps {
  data?: SectorAnalytics | null;
  loading?: boolean;
  onRefresh?: () => void;
  lastUpdated?: Date;
  sectorData?: { subscriberCount?: number } | null;
}

// Extend the interface for component-specific needs
interface PerformanceData extends ExamStat {
  examTitle: string;
  completionRate: number;
  averageScore: number;
  totalAttempts: number;
  passRate: number;
}

interface GrowthDataPoint {
  date: string;
  subscribers: number;
}

// ── Micro components ──────────────────────────────────────────────

function GrowthChip({ value }: { value: number }) {
  if (value > 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
      <ArrowUp className="h-2.5 w-2.5" />+{value}%
    </span>
  );
  if (value < 0) return (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
      <ArrowDown className="h-2.5 w-2.5" />{value}%
    </span>
  );
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
      <Minus className="h-2.5 w-2.5" />0%
    </span>
  );
}

function SectionHeader({ icon: Icon, iconBg, iconColor, title, sub, right }: {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  title: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-2.5">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </div>
        <div>
          <p className="font-semibold text-slate-900 text-sm leading-tight">{title}</p>
          <p className="text-xs text-slate-400">{sub}</p>
        </div>
      </div>
      {right}
    </div>
  );
}

function MetricBar({ label, value, max = 100, color }: {
  label: string;
  value: number;
  max?: number;
  color: string;
}) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm text-slate-600">{label}</span>
        <span className="text-sm font-bold text-slate-900 mono">{value}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ExamBarRow({ label, score, completion, attempts, passRate }: {
  label: string;
  score: number;
  completion: number;
  attempts: number;
  passRate: number;
}) {
  const pct = Math.min(score, 100);
  const barColor = pct >= 75 ? 'bg-emerald-500' : pct >= 55 ? 'bg-blue-500' : pct >= 35 ? 'bg-amber-500' : 'bg-red-400';
  const scoreColor = pct >= 75 ? 'text-emerald-700 bg-emerald-100' : pct >= 55 ? 'text-blue-700 bg-blue-100' : pct >= 35 ? 'text-amber-700 bg-amber-100' : 'text-red-700 bg-red-100';

  return (
    <div className="group py-3 border-b border-slate-50 last:border-0">
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="text-sm font-medium text-slate-800 line-clamp-1 flex-1">{label}</span>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 mono ${scoreColor}`}>
          {score}%
        </span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1.5">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span>{attempts.toLocaleString()} attempts</span>
        <span className="w-px h-3 bg-slate-200" />
        <span>{completion}% completion</span>
        <span className="w-px h-3 bg-slate-200" />
        <span>{passRate}% pass</span>
      </div>
    </div>
  );
}

function GrowthRow({ date, subscribers, prev, max }: {
  date: string;
  subscribers: number;
  prev?: number;
  max: number;
}) {
  const change = prev !== undefined ? subscribers - prev : 0;
  const pct = max > 0 ? Math.max((subscribers / max) * 100, 4) : 4;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="text-xs text-slate-400 w-16 flex-shrink-0 mono">{date}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm font-semibold text-slate-800 mono w-14 text-right flex-shrink-0">
        {subscribers.toLocaleString()}
      </span>
      {change !== 0 && (
        <span className={`text-xs font-semibold w-10 text-right flex-shrink-0 ${change > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
          {change > 0 ? '+' : ''}{change}
        </span>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="w-9 h-9 bg-slate-100 rounded-xl" />
        <div className="w-12 h-5 bg-slate-100 rounded-full" />
      </div>
      <div className="h-7 w-20 bg-slate-100 rounded-lg mb-2" />
      <div className="h-3 w-28 bg-slate-100 rounded" />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────

export function AnalyticsDashboard({
  data,
  loading = false,
  onRefresh,
  lastUpdated,
  sectorData,
}: AnalyticsDashboardProps) {

  // If loading or no data, show skeleton
  if (loading || !data) {
    return (
      <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, index: number) => <SkeletonCard key={index} />)}
        </div>
      </div>
    );
  }

  // Safe access with defaults
  const examStats = Array.isArray(data.examStats) ? data.examStats : [];
  const totalExams = data.totalExams || 0;
  const totalAttempts = data.totalAttempts || 0;
  const totalPassed = data.totalPassed || 0;
  const averageScore = data.averageScore || 0;
  const passRate = data.passRate || 0;
  const sectorName = data.sectorName || 'Sector';

  // Get subscriber count from sectorData (from sectors API)
  const subscriberCount = sectorData?.subscriberCount || 0;

  // Transform exam stats to performance data
  const performanceData: PerformanceData[] = examStats.map((stat: ExamStat) => ({
    examId: stat.examId || '',
    examTitle: stat.examTitle || 'Unknown Exam',
    attempts: stat.attempts || 0,
    passed: stat.passed || 0,
    passRate: stat.passRate || 0,
    averageScore: stat.passRate || 0,
    totalAttempts: stat.attempts || 0,
    completionRate: stat.attempts ? Math.round((stat.attempts / (totalAttempts || 1)) * 100) : 0
  }));

  // Mock growth data
  const growthData: GrowthDataPoint[] = [
    { date: 'Feb 15', subscribers: 1240 },
    { date: 'Feb 16', subscribers: 1280 },
    { date: 'Feb 17', subscribers: 1350 },
    { date: 'Feb 18', subscribers: 1420 },
    { date: 'Feb 19', subscribers: 1510 },
    { date: 'Feb 20', subscribers: 1580 },
    { date: 'Feb 21', subscribers: 1640 },
    { date: 'Feb 22', subscribers: 1720 },
  ];

  const completionRate = totalAttempts > 0
    ? Math.round((totalPassed / totalAttempts) * 100)
    : 0;

  const completionMeta = (() => {
    if (completionRate >= 80) return { label: 'Excellent', color: 'text-emerald-600', bar: 'bg-emerald-500' };
    if (completionRate >= 60) return { label: 'Good', color: 'text-blue-600', bar: 'bg-blue-500' };
    if (completionRate >= 40) return { label: 'Average', color: 'text-amber-600', bar: 'bg-amber-500' };
    return { label: 'Needs work', color: 'text-red-500', bar: 'bg-red-500' };
  })();

  const scoreMeta = averageScore >= 70
    ? { bg: 'bg-emerald-50', ic: 'text-emerald-600' }
    : { bg: 'bg-red-50', ic: 'text-red-500' };

  const maxSubscribers = Math.max(...(growthData.map((d: GrowthDataPoint) => d.subscribers) || [1]));

  const statCards = [
    {
      title: 'Subscribers',
      value: subscriberCount.toLocaleString(),
      sub: 'active users',
      icon: Users,
      bg: 'bg-blue-50',
      ic: 'text-blue-600',
      growth: 12,
    },
    {
      title: 'Exams',
      value: totalExams.toLocaleString(),
      sub: 'available',
      icon: FileText,
      bg: 'bg-purple-50',
      ic: 'text-purple-600',
    },
    {
      title: 'Attempts',
      value: totalAttempts.toLocaleString(),
      sub: 'total runs',
      icon: Clock,
      bg: 'bg-amber-50',
      ic: 'text-amber-600',
    },
    {
      title: 'Avg Score',
      value: `${averageScore}%`,
      sub: 'across all exams',
      icon: TrendingUp,
      bg: scoreMeta.bg,
      ic: scoreMeta.ic,
    },
  ];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="space-y-5">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        .mono { font-family: 'DM Mono', monospace; }
      `}</style>

      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-900 text-lg">{sectorName} Analytics</h2>
          {lastUpdated && (
            <p className="text-xs text-slate-400 mt-0.5">
              Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600
              bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50
              disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map(({ title, value, sub, icon: Icon, bg, ic, growth }) => (
          <div key={title} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${bg}`}>
                <Icon className={`h-4 w-4 ${ic}`} />
              </div>
              {growth !== undefined && <GrowthChip value={growth} />}
            </div>
            <div className="mono text-2xl font-bold text-slate-900 leading-none">{value}</div>
            <div className="text-xs text-slate-400 mt-1.5">{title} · {sub}</div>
          </div>
        ))}
      </div>

      {/* Completion Rate + Performance Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Completion */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <SectionHeader
            icon={Target} iconBg="bg-blue-50" iconColor="text-blue-600"
            title="Completion Rate" sub="Overall exam finishes"
          />

          <div className="flex items-end gap-3 mb-4">
            <span className="mono text-5xl font-bold text-slate-900 leading-none">
              {completionRate}
            </span>
            <div className="mb-1">
              <span className="text-2xl font-bold text-slate-400">%</span>
              <p className={`text-xs font-semibold mt-0.5 ${completionMeta.color}`}>
                {completionMeta.label}
              </p>
            </div>
          </div>

          {/* Track */}
          <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-5">
            <div
              className={`h-full rounded-full transition-all duration-700 ${completionMeta.bar}`}
              style={{ width: `${completionRate}%` }}
            />
          </div>

          {/* Mini stats */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
            {[
              { label: 'Pass Rate', value: `${Math.round(passRate)}%` },
              { label: 'Avg Score', value: `${averageScore}%` },
              { label: 'Growth', node: <GrowthChip value={12} /> },
            ].map(({ label, value, node }, index: number) => (
              <div key={index} className="text-center">
                <p className="text-xs text-slate-400 mb-1">{label}</p>
                {node
                  ? <div className="flex justify-center">{node}</div>
                  : <p className="mono font-bold text-slate-900 text-sm">{value}</p>
                }
              </div>
            ))}
          </div>
        </div>

        {/* Performance overview */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <SectionHeader
            icon={BarChart3} iconBg="bg-purple-50" iconColor="text-purple-600"
            title="Performance Overview" sub="Key metrics"
          />
          <div className="space-y-4">
            <MetricBar label="Average Score" value={averageScore} color="bg-blue-500" />
            <MetricBar label="Completion Rate" value={completionRate} color="bg-emerald-500" />
            <MetricBar label="Pass Rate" value={Math.round(passRate)} color="bg-purple-500" />
          </div>

          {/* Summary row */}
          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                <CheckCircle2 className="h-3.5 w-3.5 text-slate-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Exams</p>
                <p className="mono font-bold text-slate-900 text-sm">{totalExams}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Attempts</p>
                <p className="mono font-bold text-slate-900 text-sm">{totalAttempts.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Exam Performance + Subscriber Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Exam performance */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <SectionHeader
            icon={Award} iconBg="bg-amber-50" iconColor="text-amber-600"
            title="Exam Performance" sub="Top exams by score"
            right={
              performanceData?.length
                ? <span className="text-xs text-slate-400 mono bg-slate-100 px-2 py-0.5 rounded-full">
                  {performanceData.length} exams
                </span>
                : undefined
            }
          />

          {!performanceData?.length ? (
            <div className="flex flex-col items-center py-10 text-center">
              <BarChart3 className="h-10 w-10 text-slate-200 mb-3" />
              <p className="text-sm font-medium text-slate-500">No performance data yet</p>
              <p className="text-xs text-slate-400 mt-1">Analytics appear once exams are attempted</p>
            </div>
          ) : (
            <div>
              {performanceData.slice(0, 5).map((exam: PerformanceData, index: number) => (
                <ExamBarRow
                  key={exam.examId || index}
                  label={exam.examTitle}
                  score={exam.averageScore}
                  completion={exam.completionRate}
                  attempts={exam.totalAttempts}
                  passRate={exam.passRate}
                />
              ))}
            </div>
          )}
        </div>

        {/* Subscriber growth */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <SectionHeader
            icon={TrendingUp} iconBg="bg-emerald-50" iconColor="text-emerald-600"
            title="Subscriber Growth" sub="Recent activity"
            right={<GrowthChip value={12} />}
          />

          <div className="space-y-0.5">
            {growthData.slice(-8).map((point: GrowthDataPoint, index: number, arr: GrowthDataPoint[]) => (
              <GrowthRow
                key={point.date}
                date={point.date}
                subscribers={point.subscribers}
                prev={index > 0 ? arr[index - 1].subscribers : undefined}
                max={maxSubscribers}
              />
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Total subscribers</p>
              <p className="mono font-bold text-slate-900">{subscriberCount.toLocaleString()}</p>
            </div>
            <GrowthChip value={12} />
          </div>
        </div>
      </div>
    </div>
  );

}