'use client';

// app/(dashboard)/page.tsx

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
    dashboardService,
    DashboardPayload,
    ResolvedIdentity,
} from '@/lib/services/dashboard.service';

import { WelcomeBanner } from '@/components/dashboard/widgets/WelcomeBanner';
import { MetricsPanel } from '@/components/dashboard/widgets/MetricsPanel';
import { SectorsGrid } from '@/components/dashboard/widgets/SectorsGrid';
import { RecentResultsList } from '@/components/dashboard/widgets/RecentResultsList';
import { NotificationsPanel } from '@/components/dashboard/widgets/NotificationsPanel';
import { ActivityFeed } from '@/components/dashboard/widgets/ActivityFeed';
import { DashboardSkeleton } from '@/components/dashboard/widgets/DashboardSkeleton';
import { QuestionOfTheDay } from '@/components/dashboard/widgets/QuestionOfTheDay';
import { DidYouKnow } from '@/components/dashboard/widgets/DidYouKnow';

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

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">

                <WelcomeBanner
                    greeting={dashboardService.getGreeting()}
                    firstName={user.firstName || user.email}
                    orgName={org?.name}
                    identity={identity}
                />

                <MetricsPanel
                    adminMetrics={data?.adminMetrics ?? null}
                    personalMetrics={data?.personalMetrics ?? null}
                    wallet={data?.wallet ?? null}
                    formatBalance={dashboardService.formatBalance}
                />

                {/* ── Sectors + sidebar ───────────────────────────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                    {/* Sectors tab explorer — takes 2/3 width on xl */}
                    <div className="xl:col-span-2">
                        <SectorsGrid sectors={data?.sectors ?? []} />

                        {/* ── Results + Activity + Notifications ─────────────────── */}
                        <RecentResultsList
                            results={data?.recentResults ?? []}
                            error={data?.errors?.recentResults}
                        />
                        <ActivityFeed
                            activities={data?.recentActivity ?? []}
                            error={data?.errors?.recentActivity}
                        />
                    </div>

                    {/* Sidebar — Question of the Day + Did You Know */}
                    <div className="flex flex-col gap-4">
                        {/*
                          QuestionOfTheDay:
                            Dummy data until GET /questions/random is built.
                            Pass `question={liveQuestion}` prop to switch to real data.
                        */}
                        <QuestionOfTheDay />

                        {/*
                          DidYouKnow:
                            Dummy facts until a facts endpoint exists.
                            Pass `facts={liveFacts}` prop to switch to real data.
                        */}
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



            </div>
        </div>
    );
}