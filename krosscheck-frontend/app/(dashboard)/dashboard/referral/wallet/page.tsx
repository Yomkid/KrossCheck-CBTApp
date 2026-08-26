'use client'

import { useEffect, useState } from 'react'
import { walletService } from '@/lib/services/referral.service'
import { WithdrawButton } from '@/components/referral/WithdrawButton'
import type { WalletSummary } from '@/types/referral'

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  async function load() {
    try {
      const summary = await walletService.getSummary()
      setWallet(summary)
    } catch (err) {
      console.error('Failed to load wallet:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (isLoading) return <div className="m-6 h-24 animate-pulse rounded-lg bg-muted" />
  if (!wallet) return <p className="p-6 text-sm text-red-600">Failed to load wallet.</p>

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">PeakPay Wallet</h1>
      <div className="rounded-lg border p-6">
        <p className="text-sm text-muted-foreground">Available balance</p>
        <p className="text-3xl font-semibold">₦{wallet.balance.toLocaleString()}</p>
        <div className="mt-4">
          <WithdrawButton balance={wallet.balance} onSuccess={load} />
        </div>
      </div>
    </div>
  )
}