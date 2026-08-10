// /src/app/projecthub/admin/settings/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubSettingsData } from '@/lib/services/projecthub.service'

export default function ProjectHubSettingsPage() {
    const [settings, setSettings] = useState<HubSettingsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [saved, setSaved] = useState(false)

    useEffect(() => {
        projecthubService.settings
            .get()
            .then(setSettings)
            .catch((err) => setError(err.response?.data?.message || 'Failed to load settings'))
            .finally(() => setLoading(false))
    }, [])

    const handleChange = (field: keyof HubSettingsData, value: any) => {
        if (!settings) return
        setSettings({ ...settings, [field]: value })
        setSaved(false)
    }

    const handleSave = async () => {
        if (!settings) return
        try {
            setSaving(true)
            setError(null)
            const updated = await projecthubService.settings.update({
                platformFeePercent: Number(settings.platformFeePercent),
                verificationFee: Number(settings.verificationFee),
                autoReleaseAfterDays: Number(settings.autoReleaseAfterDays),
                maxRevisions: Number(settings.maxRevisions),
                maxBidsPerRequest: Number(settings.maxBidsPerRequest),
                requestExpiryDays: Number(settings.requestExpiryDays),
                allowPublicStore: settings.allowPublicStore,
                allowOpenRequests: settings.allowOpenRequests,
            })
            setSettings(updated)
            setSaved(true)
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to save settings')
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

    if (error && !settings) {
        return <p className="text-sm text-destructive">{error}</p>
    }

    if (!settings) return null

    return (
        <div className="mx-auto w-full max-w-2xl pb-10">
            <h1 className="text-2xl font-bold text-foreground">ProjectHub settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Platform-wide fees and limits for the marketplace
            </p>

            <div className="mt-6 space-y-5 rounded-xl border bg-card p-5">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-medium text-foreground">Platform fee (%)</label>
                        <Input
                            type="number"
                            min={0}
                            max={100}
                            value={settings.platformFeePercent}
                            onChange={(e) => handleChange('platformFeePercent', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-foreground">Verification fee (₦)</label>
                        <Input
                            type="number"
                            min={0}
                            value={settings.verificationFee}
                            onChange={(e) => handleChange('verificationFee', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-foreground">Auto-release after (days)</label>
                        <Input
                            type="number"
                            min={1}
                            value={settings.autoReleaseAfterDays}
                            onChange={(e) => handleChange('autoReleaseAfterDays', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-foreground">Max revisions</label>
                        <Input
                            type="number"
                            min={0}
                            value={settings.maxRevisions}
                            onChange={(e) => handleChange('maxRevisions', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-foreground">Max bids per request</label>
                        <Input
                            type="number"
                            min={1}
                            value={settings.maxBidsPerRequest}
                            onChange={(e) => handleChange('maxBidsPerRequest', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-foreground">Request expiry (days)</label>
                        <Input
                            type="number"
                            min={1}
                            value={settings.requestExpiryDays}
                            onChange={(e) => handleChange('requestExpiryDays', e.target.value)}
                            className="mt-1"
                        />
                    </div>
                </div>

                <div className="space-y-3 border-t pt-4">
                    <label className="flex items-center gap-2 text-sm text-foreground">
                        <input
                            type="checkbox"
                            checked={settings.allowPublicStore}
                            onChange={(e) => handleChange('allowPublicStore', e.target.checked)}
                            className="h-4 w-4 rounded border-border accent-primary"
                        />
                        Allow public store (project listings)
                    </label>
                    <label className="flex items-center gap-2 text-sm text-foreground">
                        <input
                            type="checkbox"
                            checked={settings.allowOpenRequests}
                            onChange={(e) => handleChange('allowOpenRequests', e.target.checked)}
                            className="h-4 w-4 rounded border-border accent-primary"
                        />
                        Allow open job requests
                    </label>
                </div>

                {error && <p className="text-sm text-destructive">{error}</p>}

                <div className="flex items-center gap-3 border-t pt-4">
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
                        Save settings
                    </Button>
                    {saved && <span className="text-xs text-emerald-600">Saved</span>}
                </div>
            </div>
        </div>
    )
}