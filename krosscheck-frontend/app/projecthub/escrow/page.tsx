// /src/app/projecthub/escrow/page.tsx

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck, Wallet, Clock, CheckCircle2, 
  AlertCircle, ChevronRight, Loader2, 
  DollarSign, TrendingUp, Lock,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Badge } from '@/components/system/badge'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, timeAgo, cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { HubPayment } from '@/types/projecthub'

const ESCROW_STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  HELD: { 
    label: 'Held in Escrow', 
    icon: Lock, 
    className: 'bg-blue-50 text-blue-700 border-blue-200' 
  },
  RELEASED: { 
    label: 'Released to Creator', 
    icon: CheckCircle2, 
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200' 
  },
  REFUNDED: { 
    label: 'Refunded', 
    icon: AlertCircle, 
    className: 'bg-rose-50 text-rose-700 border-rose-200' 
  },
  PARTIALLY_RELEASED: { 
    label: 'Partially Released', 
    icon: TrendingUp, 
    className: 'bg-amber-50 text-amber-700 border-amber-200' 
  },
}

export default function EscrowPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  const [payments, setPayments] = useState<HubPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalHeld, setTotalHeld] = useState(0)
  const [totalReleased, setTotalReleased] = useState(0)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/escrow')
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (!isAuthenticated) return

    const fetchEscrowData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Get all orders with payments
        const ordersResponse = await projecthubService.orders.list({
          role: 'buyer',
          limit: 100,
        })

        // Extract payments from orders
        const paymentsList = ordersResponse.items
          .filter(o => o.payment)
          .map(o => o.payment!)
          .filter(p => p) // Remove undefined

        setPayments(paymentsList)

        // Calculate totals
        const held = paymentsList
          .filter(p => p.status === 'HELD')
          .reduce((sum, p) => sum + p.amount, 0)
        
        const released = paymentsList
          .filter(p => p.status === 'RELEASED')
          .reduce((sum, p) => sum + p.amount, 0)

        setTotalHeld(held)
        setTotalReleased(released)

      } catch (err: any) {
        console.error('Failed to fetch escrow data:', err)
        setError(err.response?.data?.message || 'Failed to load escrow data')
      } finally {
        setLoading(false)
      }
    }

    fetchEscrowData()
  }, [isAuthenticated])

  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading escrow data...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Failed to load escrow</h2>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Escrow Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your payments held in escrow and release history
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Protected
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-blue-50 border-blue-200 p-4">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-blue-600" />
            <p className="text-sm font-medium text-blue-800">Held in Escrow</p>
          </div>
          <p className="text-2xl font-bold text-blue-900 mt-1">
            {formatCurrency(totalHeld)}
          </p>
          <p className="text-xs text-blue-700 mt-1">
            {payments.filter(p => p.status === 'HELD').length} active payments
          </p>
        </div>

        <div className="rounded-xl border bg-emerald-50 border-emerald-200 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-800">Released</p>
          </div>
          <p className="text-2xl font-bold text-emerald-900 mt-1">
            {formatCurrency(totalReleased)}
          </p>
          <p className="text-xs text-emerald-700 mt-1">
            {payments.filter(p => p.status === 'RELEASED').length} completed
          </p>
        </div>

        <div className="rounded-xl border bg-amber-50 border-amber-200 p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            <p className="text-sm font-medium text-amber-800">Total Transactions</p>
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-1">
            {payments.length}
          </p>
          <p className="text-xs text-amber-700 mt-1">
            Total amount: {formatCurrency(payments.reduce((sum, p) => sum + p.amount, 0))}
          </p>
        </div>
      </div>

      {/* Escrow Transactions List */}
      <div className="rounded-xl border bg-card">
        <div className="px-4 py-3 border-b">
          <h2 className="font-semibold">Escrow Transactions</h2>
        </div>

        {payments.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No escrow transactions"
            description="You haven't made any escrow payments yet."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/projecthub">Browse marketplace</Link>
              </Button>
            }
          />
        ) : (
          <div className="divide-y">
            {payments.map(payment => {
              const config = ESCROW_STATUS_CONFIG[payment.status] || ESCROW_STATUS_CONFIG.HELD
              const Icon = config.icon
              const isHeld = payment.status === 'HELD'
              
              // ✅ Safe access with fallback
              const orderId = (payment as any).orderId || 'unknown'
              const orderIdDisplay = orderId !== 'unknown' ? orderId.slice(0, 8) : 'N/A'
              const hasOrderLink = orderId !== 'unknown'

              return (
                <div key={payment.id} className="flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors">
                  <div className={cn(
                    'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border',
                    config.className
                  )}>
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {formatCurrency(payment.amount)}
                      </p>
                      <Badge className={config.className}>
                        {config.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {hasOrderLink ? `Order #${orderIdDisplay} · ` : 'Payment · '}
                      {payment.heldAt ? ` Held ${timeAgo(payment.heldAt)}` : ' Processing'}
                      {payment.releasedAt && ` · Released ${timeAgo(payment.releasedAt)}`}
                    </p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span>Platform Fee: {formatCurrency(payment.platformFee)}</span>
                      <span>Creator Share: {formatCurrency(payment.creatorShare)}</span>
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    {hasOrderLink ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/projecthub/orders/${orderId}`}>
                          View Order
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" disabled>
                        View Order
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* How Escrow Works */}
      <div className="rounded-xl border bg-muted/30 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">How Escrow Works</p>
            <ul className="text-xs text-muted-foreground mt-1 space-y-1 list-disc pl-4">
              <li>Your payment is held securely until you approve the delivery</li>
              <li>Platform fee (20%) is deducted when payment is released</li>
              <li>Creator receives 80% after your approval</li>
              <li>Disputes are resolved by our team if needed</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}