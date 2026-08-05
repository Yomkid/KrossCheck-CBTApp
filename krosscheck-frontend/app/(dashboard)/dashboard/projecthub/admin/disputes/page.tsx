// /app/projecthub/admin/disputes/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronRight, AlertTriangle, Scale, CheckCircle2, XCircle,
  Loader2, AlertCircle, Clock, User, Search,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Textarea } from '@/components/system/textarea'
import { Badge } from '@/components/system/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import { projecthubService } from '@/lib/services/projecthub.service'
import { cn, formatCurrency, timeAgo } from '@/lib/utils/projecthub'
import type { HubDispute } from '@/types/projecthub'
import { Label } from 'recharts'

const STATUS_COLORS = {
  OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
  UNDER_REVIEW: 'bg-blue-50 text-blue-700 border-blue-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-muted text-muted-foreground border-border',
}

const OUTCOME_LABELS = {
  REFUND_BUYER: 'Refund buyer',
  RELEASE_CREATOR: 'Release to creator',
  PARTIAL: 'Partial release',
  NO_ACTION: 'No action',
}

export default function AdminDisputesPage() {
  const router = useRouter()
  const { isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  const [disputes, setDisputes] = useState<HubDispute[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDispute, setSelectedDispute] = useState<HubDispute | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED'>('all')
  const [resolving, setResolving] = useState(false)
  const [resolution, setResolution] = useState('')
  const [outcome, setOutcome] = useState<'REFUND_BUYER' | 'RELEASE_CREATOR' | 'PARTIAL' | 'NO_ACTION'>('NO_ACTION')
  const [partialAmount, setPartialAmount] = useState('')

  // ✅ Only check authentication - backend handles permissions
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/admin/disputes')
    }
  }, [isAuthenticated, isLoading, router])

  // Load disputes - backend will return 403 if no permission
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchDisputes = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await projecthubService.admin.listDisputes({
          page: 1,
          limit: 50,
        })
        setDisputes(response.items)
      } catch (err: any) {
        console.error('Failed to fetch disputes:', err)
        if (err.response?.status === 403) {
          router.push('/projecthub')
          return
        }
        setError(err.response?.data?.message || 'Failed to load disputes')
      } finally {
        setLoading(false)
      }
    }

    fetchDisputes()
  }, [isAuthenticated, router])

  // Filter disputes
  const filtered = disputes.filter(d => {
    const matchesSearch = d.reason?.toLowerCase().includes(search.toLowerCase()) ||
                         d.description?.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || d.status === filter
    return matchesSearch && matchesFilter
  })

  // Handle resolve - backend handles authorization
  const handleResolve = async () => {
    if (!selectedDispute) return

    setResolving(true)
    try {
      await projecthubService.admin.resolveDispute(selectedDispute.id, {
        outcome,
        resolution,
        partialAmount: outcome === 'PARTIAL' ? parseFloat(partialAmount) : undefined,
      })
      
      // Refresh list
      const response = await projecthubService.admin.listDisputes({
        page: 1,
        limit: 50,
      })
      setDisputes(response.items)
      setSelectedDispute(null)
      setResolution('')
      setPartialAmount('')
      setOutcome('NO_ACTION')
    } catch (err: any) {
      console.error('Failed to resolve dispute:', err)
      alert(err.response?.data?.message || 'Failed to resolve dispute')
    } finally {
      setResolving(false)
    }
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading disputes...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state (including 403 from backend)
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Access Denied</h2>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button asChild className="mt-4">
          <Link href="/projecthub">Back to Marketplace</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">ProjectHub</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Admin</span>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Disputes</span>
      </nav>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Disputes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Review and resolve buyer-creator disputes
          </p>
        </div>
        <Badge variant="outline" className="gap-1">
          <Scale className="h-3.5 w-3.5" />
          Admin
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: disputes.length, color: 'text-foreground' },
          { label: 'Open', value: disputes.filter(d => d.status === 'OPEN').length, color: 'text-amber-600' },
          { label: 'Under Review', value: disputes.filter(d => d.status === 'UNDER_REVIEW').length, color: 'text-blue-600' },
          { label: 'Resolved', value: disputes.filter(d => d.status === 'RESOLVED').length, color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search disputes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'OPEN', 'UNDER_REVIEW', 'RESOLVED'] as const).map(f => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f.toLowerCase()}
            </Button>
          ))}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Scale className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-2">No disputes</h2>
          <p className="text-sm text-muted-foreground">
            {search || filter !== 'all' ? 'Try adjusting your filters.' : 'All disputes have been resolved.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(dispute => (
            <div
              key={dispute.id}
              className="rounded-xl border bg-card p-4 hover:border-foreground/20 transition-colors cursor-pointer"
              onClick={() => setSelectedDispute(dispute)}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    <p className="text-sm font-medium text-foreground">{dispute.reason}</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{dispute.description}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {timeAgo(dispute.createdAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      Order #{dispute.orderId.slice(0, 8)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge className={STATUS_COLORS[dispute.status]}>
                    {dispute.status.replace('_', ' ')}
                  </Badge>
                  {dispute.status === 'OPEN' || dispute.status === 'UNDER_REVIEW' ? (
                    <Button size="sm" onClick={() => setSelectedDispute(dispute)}>
                      <Scale className="h-3.5 w-3.5 mr-1.5" />
                      Resolve
                    </Button>
                  ) : dispute.status === 'RESOLVED' && (
                    <span className="text-xs text-emerald-600">
                      Resolved: {OUTCOME_LABELS[dispute.outcome as keyof typeof OUTCOME_LABELS]}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolve Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Resolve Dispute</h2>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDispute(null)}>
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            {/* Dispute details */}
            <div className="rounded-xl bg-muted/30 p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <p className="font-medium text-foreground">{selectedDispute.reason}</p>
              </div>
              <p className="text-sm text-muted-foreground">{selectedDispute.description}</p>
              {selectedDispute.evidence && selectedDispute.evidence.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground">Evidence:</p>
                  {selectedDispute.evidence.map((url, i) => (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline block">
                      {url}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Resolution form */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Outcome</Label>
                <Select value={outcome} onValueChange={v => setOutcome(v as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select outcome" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="REFUND_BUYER">Refund buyer</SelectItem>
                    <SelectItem value="RELEASE_CREATOR">Release to creator</SelectItem>
                    <SelectItem value="PARTIAL">Partial release</SelectItem>
                    <SelectItem value="NO_ACTION">No action</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {outcome === 'PARTIAL' && (
                <div className="space-y-1.5">
                  <Label>Partial Amount (₦)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Enter amount to release"
                    value={partialAmount}
                    onChange={e => setPartialAmount(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Resolution Notes</Label>
                <Textarea
                  placeholder="Explain the resolution..."
                  rows={3}
                  value={resolution}
                  onChange={e => setResolution(e.target.value)}
                />
              </div>

              <Button
                className="w-full"
                onClick={handleResolve}
                disabled={resolving || !resolution.trim() || !outcome}
              >
                {resolving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                Resolve Dispute
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}