// /src/hooks/useProjectHubAccess.ts

'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubCreatorProfile } from '@/lib/services/projecthub.service'

const PROJECTHUB_ADMIN_PERMISSIONS = [
    'PROJECTHUB_MANAGE_VERIFICATIONS',
    'ADMIN_PROJECTHUB_MANAGE_VERIFICATIONS',
    'PROJECTHUB_MANAGE_DISPUTES',
    'PROJECTHUB_MANAGE_DASHBOARDS',
    'PROJECTHUB_MANAGE_SETTINGS',
]

interface ProjectHubAccess {
    loading: boolean
    isCreator: boolean
    isVerifiedCreator: boolean
    creatorProfile: HubCreatorProfile | null
    isAdmin: boolean
}

export function useProjectHubAccess(): ProjectHubAccess {
    // permissions + memberships already come straight off AuthContext —
    // no separate profile fetch needed, they're populated by applyProfile()
    // from /auth/me on login/refresh.
    const { user, permissions, memberships, isLoading: authLoading } = useAuth()
    const [creatorLoading, setCreatorLoading] = useState(true)
    const [creatorProfile, setCreatorProfile] = useState<HubCreatorProfile | null>(null)

    useEffect(() => {
        if (!user) {
            setCreatorLoading(false)
            return
        }

        let cancelled = false
        setCreatorLoading(true)

        projecthubService.creator
            .getMe()
            .then((profile) => {
                if (!cancelled) setCreatorProfile(profile)
            })
            .catch(() => {
                // 404 just means "not a creator yet" — not an error state
                if (!cancelled) setCreatorProfile(null)
            })
            .finally(() => {
                if (!cancelled) setCreatorLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [user])

    const isSystemAdmin = memberships.some(
        (m) => m.org?.isSystem && m.role?.isSystem,
    )
    const hasAdminPerm = PROJECTHUB_ADMIN_PERMISSIONS.some((p) => permissions.includes(p))

    return {
        loading: authLoading || creatorLoading,
        isCreator: !!creatorProfile,
        isVerifiedCreator: !!creatorProfile?.isVerified,
        creatorProfile,
        isAdmin: isSystemAdmin || hasAdminPerm,
    }
}