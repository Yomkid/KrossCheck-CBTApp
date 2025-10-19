// src/app/dashboard/billing/subscriptions/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, CheckCircle2, XCircle, Clock, Building2, User } from 'lucide-react';
import { billingService, Subscription, Plan } from '@/lib/services/billing.service';

export default function SubscriptionsPage() {
    const { user, org: activeOrg } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const [userSubscriptions, setUserSubscriptions] = useState<Subscription[]>([]);
    const [orgSubscriptions, setOrgSubscriptions] = useState<Subscription[]>([]);
    const [plans, setPlans] = useState<Plan[]>([]);

    useEffect(() => {
        loadSubscriptions();
    }, [activeOrg?.id]);

    const loadSubscriptions = async () => {
        try {
            setLoading(true);
            setError('');

            const [subscriptionsData, plansData] = await Promise.all([
                billingService.getSubscriptions(),
                billingService.getPlans()
            ]);

            setUserSubscriptions(subscriptionsData.userSubscriptions);
            setOrgSubscriptions(subscriptionsData.orgSubscriptions);
            setPlans(plansData);

        } catch (err: any) {
            console.error('Error loading subscriptions:', err);
            setError(err.response?.data?.message || 'Failed to load subscriptions');
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            active: { variant: 'default' as const, icon: CheckCircle2, label: 'Active' },
            canceled: { variant: 'secondary' as const, icon: XCircle, label: 'Canceled' },
            past_due: { variant: 'destructive' as const, icon: Clock, label: 'Past Due' },
            incomplete: { variant: 'secondary' as const, icon: Clock, label: 'Incomplete' },
            trialing: { variant: 'default' as const, icon: Clock, label: 'Trial' },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.incomplete;
        const Icon = config.icon;

        return (
            <Badge variant={config.variant} className="flex items-center gap-1">
                <Icon className="h-3 w-3" />
                {config.label}
            </Badge>
        );
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-gray-900">Subscriptions</h1>
                    <p className="text-gray-600">
                        Manage your personal and organization subscriptions
                    </p>
                </div>

                <Button asChild>
                    <a href="/dashboard/billing/plans">
                        Browse Plans
                    </a>
                </Button>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Tabs defaultValue="personal" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="personal" className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Personal Subscriptions
                        {userSubscriptions.length > 0 && (
                            <Badge variant="secondary" className="ml-2">
                                {userSubscriptions.length}
                            </Badge>
                        )}
                    </TabsTrigger>

                    {activeOrg && (
                        <TabsTrigger value="organization" className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            Organization Subscriptions
                            {orgSubscriptions.length > 0 && (
                                <Badge variant="secondary" className="ml-2">
                                    {orgSubscriptions.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                    )}
                </TabsList>

                {/* Personal Subscriptions */}
                <TabsContent value="personal">
                    {userSubscriptions.length === 0 ? (
                        <Card>
                            <CardContent className="text-center py-12">
                                <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    No Personal Subscriptions
                                </h3>
                                <p className="text-gray-500 mb-4">
                                    You don't have any personal subscriptions yet.
                                </p>
                                <Button asChild>
                                    <a href="/dashboard/billing/plans?type=personal">
                                        Browse Personal Plans
                                    </a>
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {userSubscriptions.map((subscription) => (
                                <SubscriptionCard
                                    key={subscription.id}
                                    subscription={subscription}
                                    type="personal"
                                />
                            ))}
                        </div>
                    )}
                </TabsContent>

                {/* Organization Subscriptions */}
                {activeOrg && (
                    <TabsContent value="organization">
                        {orgSubscriptions.length === 0 ? (
                            <Card>
                                <CardContent className="text-center py-12">
                                    <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        No Organization Subscriptions
                                    </h3>
                                    <p className="text-gray-500 mb-4">
                                        Your organization doesn't have any subscriptions yet.
                                    </p>
                                    <Button asChild>
                                        <a href="/dashboard/billing/plans?type=organization">
                                            Browse Organization Plans
                                        </a>
                                    </Button>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {orgSubscriptions.map((subscription) => (
                                    <SubscriptionCard
                                        key={subscription.id}
                                        subscription={subscription}
                                        type="organization"
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}

// Subscription Card Component
function SubscriptionCard({
    subscription,
    type
}: {
    subscription: Subscription;
    type: 'personal' | 'organization';
}) {
    const getStatusBadge = (status: string) => {
        const statusConfig = {
            active: { variant: 'default' as const, icon: CheckCircle2, label: 'Active' },
            canceled: { variant: 'secondary' as const, icon: XCircle, label: 'Canceled' },
            past_due: { variant: 'destructive' as const, icon: Clock, label: 'Past Due' },
            incomplete: { variant: 'secondary' as const, icon: Clock, label: 'Incomplete' },
            trialing: { variant: 'default' as const, icon: Clock, label: 'Trial' },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.incomplete;
        const Icon = config.icon;

        return (
            <Badge variant={config.variant} className="flex items-center gap-1">
                <Icon className="h-3 w-3" />
                {config.label}
            </Badge>
        );
    };

    return (
        <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{subscription.plan.name}</CardTitle>
                    {getStatusBadge(subscription.status)}
                </div>
                <CardDescription>
                    {type === 'personal' ? 'Personal Subscription' : 'Organization Subscription'}
                    {subscription.sectorId && (
                        <span className="block text-xs mt-1">
                            Sector: {subscription.sectorId}
                        </span>
                    )}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Billing Cycle:</span>
                        <span className="font-medium capitalize">
                            {subscription.plan.billingCycle?.toLowerCase() || 'monthly'}
                        </span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Price:</span>
                        <span className="font-medium">
                            ₦{(Number(subscription.plan.price)).toLocaleString()}
                            <span className="text-gray-500 text-xs ml-1">
                                /{subscription.plan.billingCycle.toLowerCase() === 'yearly' ? 'year' : 'month'}
                            </span>
                        </span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Renews:</span>
                        <span className="font-medium">
                            {new Date(subscription.endDate).toLocaleDateString()}
                        </span>
                    </div>
                </div>

                <div className="pt-4 border-t">
                    <h4 className="text-sm font-medium mb-2">Features:</h4>
                    <ul className="text-xs text-gray-600 space-y-1">
                        {Array.isArray(subscription.plan.features) && subscription.plan.features.slice(0, 3).map((feature: string, index: number) => (
                            <li key={index} className="flex items-center">
                                <CheckCircle2 className="h-3 w-3 text-green-500 mr-2" />
                                <span>{feature}</span>
                            </li>
                        ))}
                        {Array.isArray(subscription.plan.features) && subscription.plan.features.length > 3 && (
                            <li className="text-gray-400">
                                +{subscription.plan.features.length - 3} more features
                            </li>
                        )}
                    </ul>
                </div>

                <div className="flex space-x-2 pt-2">
                    <Button variant="outline" size="sm" className="flex-1">
                        Manage
                    </Button>
                    {subscription.status === 'ACTIVE' && (
                        <Button variant="outline" size="sm" className="flex-1">
                            Upgrade
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}