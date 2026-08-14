// /src/components/projecthub/FeatureProjectDialog.tsx

'use client'

import { useState } from 'react'
import { X, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { projecthubService } from '@/lib/services/projecthub.service'

interface FeatureProjectDialogProps {
  projectId: string
  projectTitle: string
  pricePerDay: number
  maxDays: number
  onClose: () => void
  onSuccess: () => void
}

export function FeatureProjectDialog({
  projectId,
  projectTitle,
  pricePerDay,
  maxDays,
  onClose,
  onSuccess,
}: FeatureProjectDialogProps) {
  const [days, setDays] = useState(Math.min(7, maxDays))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const estimatedCost = days * pricePerDay

  const handlePurchase = async () => {
    try {
      setLoading(true)
      setError(null)
      await projecthubService.featured.purchase(projectId, days)
      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to purchase featured placement')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <h2 className="text-sm font-semibold text-foreground">Feature this project</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <p className="mt-2 line-clamp-1 text-xs text-muted-foreground">{projectTitle}</p>

        <div className="mt-4">
          <label className="text-xs font-medium text-foreground">Duration (days)</label>
          <Input
            type="number"
            min={1}
            max={maxDays}
            value={days}
            onChange={(e) => setDays(Math.max(1, Math.min(maxDays, Number(e.target.value))))}
            className="mt-1"
          />
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Max {maxDays} days · ₦{pricePerDay.toLocaleString()}/day
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Estimated cost</span>
          <span className="font-semibold text-foreground">₦{estimatedCost.toLocaleString()}</span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Free monthly credits (if any) are used automatically before charging your wallet.
        </p>

        {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

        <div className="mt-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handlePurchase} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Feature now'}
          </Button>
        </div>
      </div>
    </div>
  )
}