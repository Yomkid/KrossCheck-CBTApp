'use client';

// components/dashboard/widgets/MetricsPanel.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Renders different stat cards depending on what data the backend sent.
//
// adminMetrics non-null  → System Administrator view (platform-wide totals)
// personalMetrics        → Personal view (wallet + exam stats from /me/results/summary)
//
// Zero role name checking. Zero permission checking.
// ─────────────────────────────────────────────────────────────────────────────

import {
    Users, Building2, FileText, CreditCard,
    CheckCircle, BookOpen, Wallet, TrendingDown, XCircle,
    AlertCircle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
    AdminMetrics,
    PersonalMetrics,
    DashboardWallet,
} from '@/lib/services/dashboard.service';
import Link from 'next/link';

interface Props {
    adminMetrics:    AdminMetrics | null;
    personalMetrics: PersonalMetrics | null;
    wallet:          DashboardWallet | null;
    formatBalance:   (n: number, c?: string) => string;
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
    label, value, icon: Icon, accent, sub,
}: {
    label:  string;
    value:  string | number;
    icon:   React.ElementType;
    accent: string;
    sub?:   string;
}) {
    return (
        <Card className="border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
                <div className={`w-9 h-9 rounded-xl ${accent} flex items-center justify-center mb-3`}>
                    <Icon className="h-4 w-4 text-white" />
                </div>
                <p className="text-2xl font-bold text-slate-900 leading-none">{value}</p>
                <p className="text-xs text-slate-500 mt-1">{label}</p>
                {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
            </CardContent>
        </Card>
    );
}

// ─── Wallet card ──────────────────────────────────────────────────────────────

function WalletCard({
    wallet, formatBalance,
}: {
    wallet:        DashboardWallet | null;
    formatBalance: (n: number, c?: string) => string;
}) {
    if (!wallet) {
        return (
            <Card className="border border-slate-200 shadow-sm">
                <CardContent className="p-4">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center mb-3">
                        <Wallet className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-slate-400 mt-2">
                        <AlertCircle className="h-4 w-4" />
                        Wallet unavailable
                    </div>
                </CardContent>
            </Card>
        );
    }

    const suspended = wallet.status === 'SUSPENDED';

    return (
        <Card className={`border shadow-sm hover:shadow-md transition-shadow ${suspended ? 'border-red-200 bg-red-50/30' : 'border-slate-200'}`}>
            <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center">
                        <Wallet className="h-4 w-4 text-white" />
                    </div>
                    {suspended && (
                        <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                            Suspended
                        </span>
                    )}
                </div>
                <p className="text-2xl font-bold text-slate-900 leading-none">
                    {formatBalance(wallet.balance, wallet.currency)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Wallet balance</p>
                <div className="flex items-center gap-1 mt-1.5 text-xs text-slate-400">
                    <TrendingDown className="h-3 w-3" />
                    <span>Daily limit: {formatBalance(wallet.dailyLimit, wallet.currency)}</span>
                </div>
                <Link
                    href="/dashboard/wallet"
                    className="text-xs text-emerald-600 hover:text-emerald-700 font-medium mt-2 inline-block transition-colors"
                >
                    Manage wallet →
                </Link>
            </CardContent>
        </Card>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MetricsPanel({ adminMetrics, personalMetrics, wallet, formatBalance }: Props) {
    // System Administrator — backend sent platform-wide admin metrics
    if (adminMetrics) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Users"   value={adminMetrics.totalUsers}         icon={Users}      accent="bg-blue-500" />
                <StatCard label="Organisations" value={adminMetrics.totalOrgs}           icon={Building2}  accent="bg-violet-500" />
                <StatCard label="Total Exams"   value={adminMetrics.totalExams}          icon={FileText}   accent="bg-amber-500" />
                <StatCard label="Subscriptions" value={adminMetrics.totalSubscriptions}  icon={CreditCard} accent="bg-rose-500" />
            </div>
        );
    }

    // Everyone else — wallet + personal exam stats
    const passRate = personalMetrics?.passRate ?? null;

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <WalletCard wallet={wallet} formatBalance={formatBalance} />

            <StatCard
                label="Exams Taken"
                value={personalMetrics?.totalExams ?? 0}
                icon={FileText}
                accent="bg-blue-500"
            />
            <StatCard
                label="Passed"
                value={personalMetrics?.passedExams ?? 0}
                icon={CheckCircle}
                accent="bg-green-500"
                sub={personalMetrics?.failedExams != null ? `${personalMetrics.failedExams} failed` : undefined}
            />
            <StatCard
                label="Pass Rate"
                value={passRate !== null ? `${passRate.toFixed(0)}%` : '—'}
                icon={BookOpen}
                accent="bg-amber-500"
                sub={personalMetrics?.averageScore != null
                    ? `Avg: ${personalMetrics.averageScore.toFixed(1)}%`
                    : undefined}
            />
        </div>
    );
}