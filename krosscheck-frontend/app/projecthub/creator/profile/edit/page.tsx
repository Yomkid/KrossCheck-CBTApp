// /src/app/projecthub/creator/profile/edit/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save, Plus, X } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubCreatorProfile, CreatorTrack } from '@/lib/services/projecthub.service'

const TRACKS: { id: CreatorTrack; label: string }[] = [
    { id: 'ACADEMIC', label: 'Academic Writer' },
    { id: 'PRACTICAL', label: 'Developer' },
    { id: 'BOTH', label: 'Both' },
]

export default function EditCreatorProfilePage() {
    const router = useRouter()
    const [profile, setProfile] = useState<HubCreatorProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [skillInput, setSkillInput] = useState('')

    useEffect(() => {
        projecthubService.creator
            .getMe()
            .then(setProfile)
            .catch((err) => setError(err.response?.data?.message || 'Failed to load profile'))
            .finally(() => setLoading(false))
    }, [])

    const addSkill = () => {
        const skill = skillInput.trim()
        if (!skill || !profile || profile.skills.includes(skill)) return
        setProfile({ ...profile, skills: [...profile.skills, skill] })
        setSkillInput('')
    }

    const removeSkill = (skill: string) => {
        if (!profile) return
        setProfile({ ...profile, skills: profile.skills.filter((s) => s !== skill) })
    }

    const handleSave = async () => {
        if (!profile) return
        try {
            setSaving(true)
            setError(null)
            await projecthubService.creator.update({
                bio: profile.bio ?? undefined,
                skills: profile.skills,
                tracks: profile.tracks,
                portfolioLinks: profile.portfolioLinks,
                socialLinks: profile.socialLinks ?? undefined,
                availableForHire: profile.availableForHire,
            })
            router.push('/projecthub/creator/profile')
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to save profile')
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        )
    }

    if (!profile) {
        return <p className="text-sm text-destructive">{error || 'Profile not found.'}</p>
    }

    return (
        <div className="mx-auto w-full max-w-2xl pb-10">
            <h1 className="text-2xl font-bold text-foreground">Edit creator profile</h1>

            <div className="mt-6 space-y-5 rounded-xl border bg-card p-5">
                <div>
                    <label className="text-xs font-medium text-foreground">Bio</label>
                    <textarea
                        value={profile.bio ?? ''}
                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                        rows={4}
                        className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                        placeholder="Tell buyers about your experience..."
                    />
                </div>

                <div>
                    <label className="text-xs font-medium text-foreground">Track</label>
                    <div className="mt-1.5 flex gap-2">
                        {TRACKS.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => setProfile({ ...profile, tracks: t.id })}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                    profile.tracks === t.id
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-muted-foreground'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-xs font-medium text-foreground">Skills</label>
                    <div className="mt-1.5 flex gap-2">
                        <Input
                            value={skillInput}
                            onChange={(e) => setSkillInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                            placeholder="e.g. React, Academic Writing"
                            className="h-9 text-sm"
                        />
                        <Button type="button" variant="outline" size="sm" onClick={addSkill}>
                            <Plus className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {profile.skills.map((skill) => (
                            <span
                                key={skill}
                                className="flex items-center gap-1 rounded-full border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground"
                            >
                                {skill}
                                <button onClick={() => removeSkill(skill)}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-xs font-medium text-foreground">Website</label>
                    <Input
                        value={profile.socialLinks?.website ?? ''}
                        onChange={(e) =>
                            setProfile({ ...profile, socialLinks: { ...profile.socialLinks, website: e.target.value } })
                        }
                        placeholder="https://..."
                        className="mt-1 h-9 text-sm"
                    />
                </div>
                <div>
                    <label className="text-xs font-medium text-foreground">GitHub username</label>
                    <Input
                        value={profile.socialLinks?.github ?? ''}
                        onChange={(e) =>
                            setProfile({ ...profile, socialLinks: { ...profile.socialLinks, github: e.target.value } })
                        }
                        className="mt-1 h-9 text-sm"
                    />
                </div>

                <label className="flex items-center gap-2 text-sm text-foreground">
                    <input
                        type="checkbox"
                        checked={profile.availableForHire}
                        onChange={(e) => setProfile({ ...profile, availableForHire: e.target.checked })}
                        className="h-4 w-4 rounded border-border accent-primary"
                    />
                    Available for hire
                </label>

                {error && <p className="text-sm text-destructive">{error}</p>}

                <div className="border-t pt-4">
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
                        Save changes
                    </Button>
                </div>
            </div>
        </div>
    )
}