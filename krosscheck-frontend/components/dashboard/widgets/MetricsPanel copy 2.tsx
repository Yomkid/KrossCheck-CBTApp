'use client';

// components/dashboard/widgets/MetricsPanel.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Compact stat strip — same aesthetic as the dummy UserStatsOverview.
// adminMetrics non-null → System Administrator (platform-wide totals)
// personalMetrics       → Everyone else (exam stats + wallet)
// ─────────────────────────────────────────────────────────────────────────────

import {
    Users, Building2, FileText, CreditCard,
    CheckCircle, BookOpen, Wallet, TrendingDown,
    XCircle, BarChart3, Trophy, Percent,
} from 'lucide-react';
import {
    AdminMetrics,
    PersonalMetrics,
    DashboardWallet,
} from '@/lib/services/dashboard.service';
import Link from 'next/link';

interface Props {
    adminMetrics:    AdminMetrics    | null;
    personalMetrics: PersonalMetrics | null;
    wallet:          DashboardWallet | null;
    formatBalance:   (n: number, c?: string) => string;
}

// ─── Single compact pill ──────────────────────────────────────────────────────

function StatPill({
    icon: Icon,
    label,
    value,
    accent,
    bg,
    href,
}: {
    icon:    React.ElementType;
    label:   string;
    value:   string | number;
    accent:  string;
    bg:      string;
    href?:   string;
}) {
    const inner = (
        <div
            className="flex flex-col justify-center px-3 py-2.5 rounded-lg h-full"
            style={{ background: bg }}
        >
            <div className="flex items-center gap-1.5 mb-0.5">
                <Icon className="h-3 w-3 flex-shrink-0" style={{ color: accent }} />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">
                    {label}
                </span>
            </div>
            <span
                className="text-[15px] font-bold font-mono leading-none"
                style={{ color: accent, fontFamily: "'DM Mono', monospace" }}
            >
                {value}
            </span>
        </div>
    );

    return href ? (
        <Link href={href} className="block hover:brightness-95 transition-all rounded-lg">
            {inner}
        </Link>
    ) : inner;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MetricsPanel({ adminMetrics, personalMetrics, wallet, formatBalance }: Props) {
    // ── System Administrator ──────────────────────────────────────────────────
    if (adminMetrics) {
        const items = [
            { icon: Users,      label: 'Users',          value: adminMetrics.totalUsers,         accent: '#3b82f6', bg: '#eff6ff' },
            { icon: Building2,  label: 'Orgs',           value: adminMetrics.totalOrgs,          accent: '#8b5cf6', bg: '#f5f3ff' },
            { icon: FileText,   label: 'Exams',          value: adminMetrics.totalExams,         accent: '#f59e0b', bg: '#fffbeb' },
            { icon: CreditCard, label: 'Subscriptions',  value: adminMetrics.totalSubscriptions, accent: '#10b981', bg: '#ecfdf5' },
        ];

        return (
            <>
                <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');`}</style>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {items.map(({ icon, label, value, accent, bg }) => (
                        <StatPill key={label} icon={icon} label={label} value={value} accent={accent} bg={bg} />
                    ))}
                </div>
            </>
        );
    }

    // ── Everyone else ─────────────────────────────────────────────────────────
    const balance   = wallet ? formatBalance(wallet.balance, wallet.currency) : '—';
    const passRate  = personalMetrics?.passRate  != null  ? `${personalMetrics.passRate.toFixed(0)}%`  : '—';
    const avgScore  = personalMetrics?.averageScore != null ? `${personalMetrics.averageScore.toFixed(1)}%` : '—';
    const passed    = personalMetrics?.passedExams  ?? 0;
    const failed    = personalMetrics?.failedExams  ?? 0;
    const total     = personalMetrics?.totalExams   ?? 0;

    const items = [
        {
            icon:   Wallet,
            label:  'Wallet',
            value:  balance,
            accent: '#10b981',
            bg:     '#ecfdf5',
            href:   '/dashboard/wallet',
        },
        {
            icon:   FileText,
            label:  'Exams',
            value:  total,
            accent: '#3b82f6',
            bg:     '#eff6ff',
        },
        {
            icon:   CheckCircle,
            label:  'Passed',
            value:  passed,
            accent: '#16a34a',
            bg:     '#f0fdf4',
        },
        {
            icon:   XCircle,
            label:  'Failed',
            value:  failed,
            accent: '#dc2626',
            bg:     '#fef2f2',
        },
        {
            icon:   Percent,
            label:  'Pass Rate',
            value:  passRate,
            accent: '#f59e0b',
            bg:     '#fffbeb',
        },
        {
            icon:   BarChart3,
            label:  'Avg Score',
            value:  avgScore,
            accent: '#8b5cf6',
            bg:     '#f5f3ff',
        },
    ];

    return (
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');`}</style>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {items.map(({ icon, label, value, accent, bg, href }) => (
                    <StatPill key={label} icon={icon} label={label} value={value} accent={accent} bg={bg} href={href} />
                ))}
            </div>

            {/* Wallet suspended warning — only shown if needed */}
            {wallet?.status === 'SUSPENDED' && (
                <div className="mt-2 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <TrendingDown className="h-3.5 w-3.5 flex-shrink-0" />
                    Your wallet is suspended. Contact support to reactivate.
                </div>
            )}
        </>
    );
}