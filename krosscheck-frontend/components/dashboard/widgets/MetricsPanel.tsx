'use client';

// components/dashboard/widgets/MetricsPanel.tsx

import {
    Users, Building2, FileText, CreditCard,
    CheckCircle, Wallet, TrendingDown,
    XCircle, BarChart3, Percent,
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

// ─── Single pill ──────────────────────────────────────────────────────────────

function StatPill({
    icon: Icon,
    label,
    value,
    accent,
    href,
}: {
    icon:   React.ElementType;
    label:  string;
    value:  string | number;
    accent: string;   // used for icon + value only
    href?:  string;
}) {
    const inner = (
        <div className="flex flex-col justify-center px-3 py-2.5 rounded-lg h-full bg-white shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-1.5 mb-0.5">
                <Icon className="h-3 w-3 flex-shrink-0" style={{ color: accent }} />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 truncate">
                    {label}
                </span>
            </div>
            <span
                className="text-[15px] font-bold leading-none"
                style={{ color: accent, fontFamily: "'DM Mono', monospace" }}
            >
                {value}
            </span>
        </div>
    );

    return href ? (
        <Link href={href} className="block rounded-lg">
            {inner}
        </Link>
    ) : inner;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function MetricsPanel({ adminMetrics, personalMetrics, wallet, formatBalance }: Props) {

    // ── Admin ─────────────────────────────────────────────────────────────────
    if (adminMetrics) {
        const items = [
            { icon: Users,      label: 'Users',         value: adminMetrics.totalUsers,         accent: '#3b82f6' },
            { icon: Building2,  label: 'Orgs',          value: adminMetrics.totalOrgs,          accent: '#8b5cf6' },
            { icon: FileText,   label: 'Exams',         value: adminMetrics.totalExams,         accent: '#f59e0b' },
            { icon: CreditCard, label: 'Subscriptions', value: adminMetrics.totalSubscriptions, accent: '#10b981' },
        ];

        return (
            <>
                <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@500&display=swap');`}</style>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {items.map(({ icon, label, value, accent }) => (
                        <StatPill key={label} icon={icon} label={label} value={value} accent={accent} />
                    ))}
                </div>
            </>
        );
    }

    // ── Regular user ──────────────────────────────────────────────────────────
    const balance  = wallet ? formatBalance(wallet.balance, wallet.currency) : '—';
    const passRate = personalMetrics?.passRate    != null ? `${personalMetrics.passRate.toFixed(0)}%`    : '—';
    const avgScore = personalMetrics?.averageScore != null ? `${personalMetrics.averageScore.toFixed(1)}%` : '—';

    const items = [
        { icon: Wallet,      label: 'Wallet',    value: balance,                            accent: '#10b981', href: '/dashboard/wallet' },
        { icon: FileText,    label: 'Exams',     value: personalMetrics?.totalExams  ?? 0,  accent: '#3b82f6' },
        { icon: CheckCircle, label: 'Passed',    value: personalMetrics?.passedExams ?? 0,  accent: '#16a34a' },
        { icon: XCircle,     label: 'Failed',    value: personalMetrics?.failedExams ?? 0,  accent: '#dc2626' },
        { icon: Percent,     label: 'Pass Rate', value: passRate,                           accent: '#f59e0b' },
        { icon: BarChart3,   label: 'Avg Score', value: avgScore,                           accent: '#8b5cf6' },
    ];

    return (
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@500&display=swap');`}</style>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {items.map(({ icon, label, value, accent, href }) => (
                    <StatPill key={label} icon={icon} label={label} value={value} accent={accent} href={href} />
                ))}
            </div>

            {wallet?.status === 'SUSPENDED' && (
                <div className="mt-2 flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <TrendingDown className="h-3.5 w-3.5 flex-shrink-0" />
                    Your wallet is suspended. Contact support to reactivate.
                </div>
            )}
        </>
    );
}