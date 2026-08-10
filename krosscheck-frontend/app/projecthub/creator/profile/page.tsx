// /src/app/projecthub/creator/profile/page.tsx

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, BadgeCheck, Pencil, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/system/button'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubCreatorProfile } from '@/lib/services/projecthub.service'

export default function MyCreatorProfilePage() {
    const [profile, setProfile] = useState<HubCreatorProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [notFound, setNotFound] = useState(false)

    useEffect(() => {
        projecthubService.creator
            .getMe()
            .then(setProfile)
            .catch(() => setNotFound(true))
            .finally(() => setLoading(false))
    }, [])

    if (loading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        )
    }

    if (notFound || !profile) {
        return (
            <div className="mx-auto max-w-md py-16 text-center">
                <ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />
                <h2 className="mt-3 text-lg font-semibold text-foreground">
                    You're not a creator yet
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                    Create a creator profile to sell projects and bid on jobs.
                </p>
                <Button asChild className="mt-5 rounded-full">
                    <Link href="/projecthub/creator/onboarding">Become a creator</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="mx-auto w-full max-w-2xl pb-10">
            <div className="mb-5 flex items-center justify-between">
                <h1 className="text-2xl font-bold text-foreground">My creator profile</h1>
                <Button variant="outline" asChild className="rounded-full">
                    <Link href="/projecthub/creator/profile/edit">
                        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-5">
                <div className="flex items-center gap-3">
                    <CreatorAvatar user={profile.user} creatorId={profile.id} isVerified={profile.isVerified} size="lg" showBadge={false} />
                    <div>
                        <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-foreground">
                                {profile.user?.firstName} {profile.user?.lastName}
                            </p>
                            {profile.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-500" />}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {profile.isVerified ? 'Verified creator' : 'Verification pending'}
                        </p>
                    </div>
                </div>

                {profile.bio && (
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-foreground/80">
                        {profile.bio}
                    </p>
                )}

                {profile.skills?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                        {profile.skills.map((skill) => (
                            <span key={skill} className="rounded-full border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                                {skill}
                            </span>
                        ))}
                    </div>
                )}

                <div className="mt-5 grid grid-cols-3 gap-3 border-t pt-4 text-center">
                    <div>
                        <p className="text-lg font-bold text-foreground">{profile.completedOrders}</p>
                        <p className="text-[11px] text-muted-foreground">Completed</p>
                    </div>
                    <div>
                        <p className="text-lg font-bold text-foreground">{profile.averageRating.toFixed(1)}</p>
                        <p className="text-[11px] text-muted-foreground">Rating</p>
                    </div>
                    <div>
                        <p className="text-lg font-bold text-foreground">{profile.totalReviews}</p>
                        <p className="text-[11px] text-muted-foreground">Reviews</p>
                    </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <span className="text-xs text-muted-foreground">Available for hire</span>
                    <span className={`text-xs font-medium ${profile.availableForHire ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                        {profile.availableForHire ? 'Yes' : 'No'}
                    </span>
                </div>
            </div>
        </div>
    )
}