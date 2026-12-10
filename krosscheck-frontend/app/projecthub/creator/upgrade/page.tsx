// /src/app/projecthub/creator/upgrade/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { Loader2, Check, Sparkles } from 'lucide-react'
import { Button } from '@/components/system/button'
import { subscriptionService, Plan, getEntitlementValue } from '@/lib/services/subscriptions'
import { useRequirePhone } from '@/hooks/useRequirePhone'
import { PhoneCollectionModal } from '@/components/PhoneCollectionModal'

export default function CreatorUpgradePage() {
    const { requirePhone, showModal, setShowModal, handlePhoneSaved } = useRequirePhone();
    const [plans, setPlans] = useState<Plan[]>([])
    const [currentPlanCode, setCurrentPlanCode] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [subscribingId, setSubscribingId] = useState<string | null>(null)

    useEffect(() => {
        Promise.all([
            subscriptionService.getPlansByProduct('PROJECTHUB_CREATOR'),
            subscriptionService.getMine().catch(() => ({ allSubscriptions: [] })),
        ])
            .then(([planData, subData]: [Plan[], any]) => {
                setPlans(planData.sort((a, b) => Number(a.price) - Number(b.price)))
                const active = (subData.allSubscriptions ?? []).find(
                    (s: any) => s.plan?.code?.startsWith('PH_'),
                )
                setCurrentPlanCode(active?.plan?.code ?? 'PH_FREE')
            })
            .catch((err) => setError(err.response?.data?.message || 'Failed to load plans'))
            .finally(() => setLoading(false))
    }, [])

    const handleSubscribe = async (planId: string) => {
        // 🔒 Check phone first
        if (!requirePhone()) {
            return; // Modal will show
        }
        try {
            setSubscribingId(planId)
            setError(null)
            const result = await subscriptionService.subscribe(planId)
            if (result.payment?.authorization_url) {
                window.location.href = result.payment.authorization_url
            } else {
                window.location.href = '/projecthub/creator?upgraded=true'
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to start subscription')
            setSubscribingId(null)
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-5xl pb-10">
            <div className="mb-6 text-center">
                <h1 className="text-2xl font-bold text-foreground">Grow your creator business</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Lower commission, more listings, and monthly featured credits
                </p>
            </div>

            {error && <p className="mb-4 text-center text-sm text-destructive">{error}</p>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {plans.map((plan) => {
                    const commissionRate = getEntitlementValue(plan, 'commissionRate', 20)
                    const maxActiveListings = getEntitlementValue<number | null>(plan, 'maxActiveListings', 5)
                    const bidsPerMonth = getEntitlementValue<number | null>(plan, 'bidsPerMonth', 10)
                    const featuredCredits = getEntitlementValue<number>(plan, 'featuredCreditsPerMonth', 0)
                    const isFree = plan.price === 0
                    const isPopular = plan.code === 'PH_PRO'
                    const isCurrent = plan.code === currentPlanCode

                    return (
                        <div
                            key={plan.id}
                            className={`relative flex flex-col rounded-xl border bg-card p-5 ${isPopular ? 'border-primary shadow-md' : ''
                                }`}
                        >
                            {isPopular && (
                                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground">
                                    Most popular
                                </span>
                            )}

                            <h2 className="text-sm font-semibold text-foreground">{plan.name}</h2>
                            <p className="mt-2 text-2xl font-bold text-foreground">
                                {isFree ? 'Free' : `₦${plan.price.toLocaleString()}`}
                                {!isFree && <span className="text-xs font-normal text-muted-foreground">/month</span>}
                            </p>

                            <ul className="mt-4 flex-1 space-y-2.5 text-xs text-muted-foreground">
                                <li className="flex items-center gap-2">
                                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                                    {commissionRate}% platform commission
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                                    {maxActiveListings === null ? 'Unlimited' : maxActiveListings} active listings
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
                                    {bidsPerMonth === null ? 'Unlimited' : bidsPerMonth} bids per month
                                </li>
                                <li className="flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-amber-500" />
                                    {featuredCredits} free featured {featuredCredits === 1 ? 'listing' : 'listings'}/month
                                </li>
                            </ul>

                            <Button
                                className="mt-5 rounded-full"
                                variant={isPopular ? 'default' : 'outline'}
                                disabled={isFree || isCurrent || subscribingId === plan.id}
                                onClick={() => handleSubscribe(plan.id)}
                            >
                                {subscribingId === plan.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : isCurrent ? (
                                    'Current plan'
                                ) : isFree ? (
                                    'Default tier'
                                ) : (
                                    `Subscribe to ${plan.name}`
                                )}
                            </Button>
                        </div>
                    )
                })}
            </div>
            {/* Phone Collection Modal */}
            <PhoneCollectionModal
                open={showModal}
                onClose={() => setShowModal(false)}
                onSkip={() => setShowModal(false)}
                onSuccess={handlePhoneSaved}
            />
        </div>
    )
}