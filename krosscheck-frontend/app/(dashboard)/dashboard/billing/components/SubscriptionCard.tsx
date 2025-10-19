// Add this component inside the same file, after the main SubscriptionsPage component

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Subscription } from "@/lib/services/billing.service";
import { CheckCircle2, XCircle, Clock } from "lucide-react";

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