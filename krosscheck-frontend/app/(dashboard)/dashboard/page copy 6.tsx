'use client';

// app/(dashboard)/page.tsx
//
// HIERARCHY
// 1. ElegantHeroBanner  greeting + wallet + promo carousel   identity + status shortcut
// 2. MetricsPanel       performance numbers at a glance      status
// 3. QuickAccess        fast navigation shortcuts            action
// 4. SectorsGrid        content explorer                     discovery
//    + sidebar: QuestionOfTheDay, DidYouKnow, Notifications
// 5. RecentResultsList  past exam results                    history
// 6. ActivityFeed       full activity log                    detail

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
    dashboardService,
    DashboardPayload,
    ResolvedIdentity,
} from '@/lib/services/dashboard.service';

import ElegantHeroBanner from '@/components/dashboard/widgets/ElegantHeroBanner';
import { MetricsPanel } from '@/components/dashboard/widgets/MetricsPanel';
import { QuickAccess } from '@/components/dashboard/widgets/QuickAccess';
import { SectorsGrid } from '@/components/dashboard/widgets/SectorsGrid';
import { QuestionOfTheDay } from '@/components/dashboard/widgets/QuestionOfTheDay';
import { DidYouKnow } from '@/components/dashboard/widgets/DidYouKnow';
import { NotificationsPanel } from '@/components/dashboard/widgets/NotificationsPanel';
import { RecentResultsList } from '@/components/dashboard/widgets/RecentResultsList';
import { ActivityFeed } from '@/components/dashboard/widgets/ActivityFeed';
import { DashboardSkeleton } from '@/components/dashboard/widgets/DashboardSkeleton';

function readLocal(key: string): any {
    try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : null;
    } catch { return null; }
}

export default function DashboardPage() {
    const { user, org, memberships } = useAuth();

    const [data, setData] = useState<DashboardPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [identity, setIdentity] = useState<ResolvedIdentity>({
        activeRoleName: undefined,
        isSystemOrg: false,
    });

    const load = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        const resolved = dashboardService.resolveIdentity(memberships ?? [], org?.id ?? null);
        setIdentity(resolved);
        const payload = await dashboardService.load({
            userId: user.id,
            orgId: org?.id ?? null,
            rawWallet: (user as any).wallet ?? readLocal('auth_me_wallet'),
            rawMetrics: (user as any).metrics ?? readLocal('auth_me_metrics'),
            identity: resolved,
        });
        setData(payload);
        setLoading(false);
    }, [user?.id, org?.id, memberships]);

    useEffect(() => { load(); }, [load]);

    if (loading || !user) return <DashboardSkeleton />;

    // Format wallet balance for the banner — null hides the pill
    const walletBalance = data?.wallet
        ? dashboardService.formatBalance(data.wallet.balance, data.wallet.currency)
        : null;

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-4">

                {/* 1 ── Identity + promo + wallet shortcut ─────────────── */}
                <ElegantHeroBanner
                    greeting={dashboardService.getGreeting()}
                    firstName={user.firstName || user.email}
                    walletBalance={walletBalance}
                    walletHref="/dashboard/wallet"
                />

                {/* 2 ── Performance metrics ─────────────────────────────── */}
                <MetricsPanel
                    adminMetrics={data?.adminMetrics ?? null}
                    personalMetrics={data?.personalMetrics ?? null}
                    wallet={data?.wallet ?? null}
                    formatBalance={dashboardService.formatBalance}
                />

                {/* 3 ── Fast shortcuts ──────────────────────────────────── */}
                <QuickAccess />

                {/* 4 ── Content explorer + ambient sidebar ─────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                    <div className="xl:col-span-2">
                        <SectorsGrid sectors={data?.sectors ?? []} />
                        <RecentResultsList
                            results={data?.recentResults ?? []}
                            error={data?.errors?.recentResults}
                        />
                        <ActivityFeed
                            activities={data?.recentActivity ?? []}
                            error={data?.errors?.recentActivity}
                        />
                    </div>

                    {/* Sidebar stays visible while user scrolls the grid */}
                    <div className="flex flex-col gap-4 xl:sticky xl:top-6">
                        <QuestionOfTheDay />
                        <DidYouKnow />
                        <NotificationsPanel
                            notifications={data?.notifications ?? []}
                            error={data?.errors?.notifications}
                            onMarkRead={async (id) => {
                                await dashboardService.markNotificationRead(id);
                                load();
                            }}
                        />
                    </div>
                </div>

                {/* 5 & 6 ── History ────────────────────────────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                    <div className="xl:col-span-2 space-y-4">
                        <RecentResultsList
                            results={data?.recentResults ?? []}
                            error={data?.errors?.recentResults}
                        />
                        <ActivityFeed
                            activities={data?.recentActivity ?? []}
                            error={data?.errors?.recentActivity}
                        />
                    </div>
                    {/* Placeholder — future widget: leaderboard, study streak, etc. */}
                    <div className="hidden xl:block" />
                </div>

            </div>
        </div>
    );
}