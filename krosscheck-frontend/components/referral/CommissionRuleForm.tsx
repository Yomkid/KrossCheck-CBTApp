'use client'

import { useState } from 'react'
import { referralAdminService } from '@/lib/services/referral.service'
import type { ReferrerRole } from '@/types/referral'

interface CommissionRuleFormProps {
  onCreated: () => void
}

export function CommissionRuleForm({ onCreated }: CommissionRuleFormProps) {
  const [serviceKey, setServiceKey] = useState('')
  const [referrerRole, setReferrerRole] = useState<ReferrerRole>('REGULAR')
  const [commissionValue, setCommissionValue] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await referralAdminService.create({
        serviceKey: serviceKey.trim(),
        referrerRole,
        commissionValue: Number(commissionValue),
      })
      setServiceKey('')
      setCommissionValue('')
      onCreated()
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to create rule.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">Service key</label>
        <input
          value={serviceKey}
          onChange={(e) => setServiceKey(e.target.value)}
          placeholder="CBT_SUBSCRIPTION"
          required
          className="rounded border px-2 py-1 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">Referrer role</label>
        <select
          value={referrerRole}
          onChange={(e) => setReferrerRole(e.target.value as ReferrerRole)}
          className="rounded border px-2 py-1 text-sm"
        >
          <option value="REGULAR">Regular</option>
          <option value="AGENT">Agent</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground">Commission %</label>
        <input
          type="number"
          min="0"
          max="100"
          step="0.1"
          value={commissionValue}
          onChange={(e) => setCommissionValue(e.target.value)}
          required
          className="w-24 rounded border px-2 py-1 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {isSubmitting ? 'Adding…' : 'Add rule'}
      </button>

      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </form>
  )
}