'use client'

import { useState } from 'react'
import { walletService } from '@/lib/services/referral.service'

const MIN_WITHDRAWAL = 4000

interface WithdrawButtonProps {
  balance: number
  onSuccess?: () => void
}

export function WithdrawButton({ balance, onSuccess }: WithdrawButtonProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const eligible = balance >= MIN_WITHDRAWAL

  async function handleWithdraw() {
    setIsSubmitting(true)
    setMessage(null)
    try {
      const res = await walletService.withdraw()
      setMessage(res.message ?? 'Withdrawal requested — funds are on the way.')
      onSuccess?.()
    } catch (err: any) {
      setMessage(err.response?.data?.message ?? 'Withdrawal request failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleWithdraw}
        disabled={!eligible || isSubmitting}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? 'Processing…' : 'Withdraw'}
      </button>

      {!eligible && (
        <p className="mt-1 text-xs text-muted-foreground">
          Minimum withdrawal is ₦{MIN_WITHDRAWAL.toLocaleString()}. You need ₦
          {(MIN_WITHDRAWAL - balance).toLocaleString()} more.
        </p>
      )}

      {message && <p className="mt-1 text-xs">{message}</p>}
    </div>
  )
}