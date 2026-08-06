// /src/app/projecthub/requests/[id]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronRight, Clock, Users, Banknote, FileText,
  Package, Code2, Send, Info, ShieldCheck, CheckCircle2,
  AlertCircle, X, Loader2,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/system/textarea'
import { Separator } from '@/components/system/separator'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { formatCurrency, daysUntil, timeAgo, cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import type { HubRequest, HubBid } from '@/lib/services/projecthub.service'


const DELIVERABLE_ICONS: Record<string, React.ElementType> = {
  PDF: FileText,
  DOCX: FileText,
  ZIP: Package,
  GITHUB_LINK: Code2,
  EXTERNAL_LINK: Code2,
  OTHER: FileText,
}

interface PageProps {
  params: {
    id: string
  }
}

export default function RequestDetailPage({ params }: PageProps) {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const isAuthenticated = !!user?.id

  // State
  const [request, setRequest] = useState<HubRequest | null>(null)
  const [bids, setBids] = useState<HubBid[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Bid form state
  const [showBidForm, setShowBidForm] = useState(false)
  const [bidForm, setBidForm] = useState({ 
    price: '', 
    deliveryDays: '', 
    proposal: '', 
    sampleUrl: '' 
  })
  const [submitting, setSubmitting] = useState(false)
  const [bidSubmitted, setBidSubmitted] = useState(false)
  const [acceptingBid, setAcceptingBid] = useState(false)
  const [selectedBidId, setSelectedBidId] = useState<string | null>(null)
  
  // Check if user is the buyer (owner of the request)
  const isBuyer = request?.userId === user?.id
  const isCreator = false // This page is for creators to view and bid

  // Load request data
  useEffect(() => {
    const fetchRequest = async () => {
      try {
        setLoading(true)
        const data = await projecthubService.requests.getOne(params.id)
        setRequest(data)
        
        // Bids are included in the request response
        if (data.bids) {
          setBids(data.bids)
        }
      } catch (err: any) {
        console.error('Failed to fetch request:', err)
        setError(err.response?.data?.message || 'Failed to load request')
      } finally {
        setLoading(false)
      }
    }

    fetchRequest()
  }, [params.id])

  // Check authentication for bid submission
  const canBid = isAuthenticated && request?.status === 'OPEN' && !isBuyer

  function setBidField(k: keyof typeof bidForm, v: string) {
    setBidForm(p => ({ ...p, [k]: v }))
  }

  async function submitBid(e: React.FormEvent) {
    e.preventDefault()
    if (!bidForm.price || !bidForm.deliveryDays || bidForm.proposal.length < 50) return
    
    setSubmitting(true)
    try {
      await projecthubService.bids.submit({
        requestId: params.id,
        price: parseFloat(bidForm.price),
        deliveryDays: parseInt(bidForm.deliveryDays),
        proposal: bidForm.proposal.trim(),
        sampleUrl: bidForm.sampleUrl || undefined,
      })
      
      setBidSubmitted(true)
      setShowBidForm(false)
      
      // Refresh bids
      const updated = await projecthubService.requests.getOne(params.id)
      if (updated.bids) {
        setBids(updated.bids)
      }
    } catch (err: any) {
      console.error('Failed to submit bid:', err)
      alert(err.response?.data?.message || 'Failed to submit bid. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function acceptBid(bidId: string) {
    setSelectedBidId(bidId)
    setAcceptingBid(true)
    
    try {
      const order = await projecthubService.bids.accept(bidId)
      // Redirect to order page or payment
      router.push(`/projecthub/orders/${order.id}`)
    } catch (err: any) {
      console.error('Failed to accept bid:', err)
      alert(err.response?.data?.message || 'Failed to accept bid. Please try again.')
      setAcceptingBid(false)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading request...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !request) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Request not found</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'The request you\'re looking for doesn\'t exist.'}</p>
        <Button asChild>
          <Link href="/projecthub/requests/feed">Back to job feed</Link>
        </Button>
      </div>
    )
  }

  const deadlineDays = daysUntil(request.deadline)
  const isUrgent = deadlineDays <= 3
  const budgetNum = parseFloat(bidForm.price) || 0
  const estimatedEarning = Math.round(budgetNum * 0.8)

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/projecthub/requests/feed" className="hover:text-foreground">Job feed</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">{request.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ── Left: request detail ── */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex items-start justify-between gap-3 mb-3">
              <h1 className="text-xl font-bold text-foreground leading-snug">{request.title}</h1>
              <span className={cn(
                'flex-shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                request.status === 'OPEN'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-muted text-muted-foreground border-border',
              )}>
                {request.status}
              </span>
            </div>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <CategoryBadge category={request.category} />
              {request.institutionLevel && (
                <span className="border rounded-full px-2.5 py-0.5">{request.institutionLevel}</span>
              )}
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {request._count?.bids ?? 0} bid{request._count?.bids !== 1 ? 's' : ''}
              </span>
              <span className={cn('flex items-center gap-1', isUrgent && 'text-rose-600 font-medium')}>
                <Clock className="h-3.5 w-3.5" />
                {deadlineDays === 0 ? 'Due today' : `${deadlineDays} days left`}
              </span>
              <span className="flex items-center gap-1">
                <Banknote className="h-3.5 w-3.5" />
                Posted {timeAgo(request.createdAt)}
              </span>
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-2">Description</h2>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {request.description}
            </p>
          </div>

          {/* Requirements */}
          {request.requirements && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-2">Specific requirements</h2>
              <div className="rounded-xl bg-muted/40 border p-4">
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {request.requirements}
                </p>
              </div>
            </div>
          )}

          {/* Expected deliverables */}
          {request.deliverableTypes && request.deliverableTypes.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">Expected deliverables</h2>
              <div className="flex flex-wrap gap-2">
                {request.deliverableTypes.map(d => {
                  const Icon = DELIVERABLE_ICONS[d] ?? FileText
                  return (
                    <div key={d} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-foreground font-medium">{d.replace('_', ' ')}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Tech stack */}
          {request.techStack && request.techStack.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-2">Preferred tech stack</h2>
              <div className="flex flex-wrap gap-2">
                {request.techStack.map(t => (
                  <span key={t} className="rounded-lg border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Bids section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">
                {isBuyer ? `Proposals (${bids.length})` : 'Other proposals'}
              </h2>
              {canBid && !bidSubmitted && !showBidForm && (
                <Button size="sm" onClick={() => setShowBidForm(true)}>
                  Submit a bid
                </Button>
              )}
            </div>

            {/* Bid submitted confirmation */}
            {bidSubmitted && (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4 mb-4">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-emerald-800">Bid submitted successfully!</p>
                  <p className="text-xs text-emerald-700 mt-0.5">The buyer will be notified and can accept your proposal.</p>
                </div>
              </div>
            )}

            {/* Bid form */}
            {showBidForm && (
              <form onSubmit={submitBid} className="rounded-xl border bg-card p-5 mb-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Your proposal</h3>
                  <button type="button" onClick={() => setShowBidForm(false)}>
                    <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="bid-price" className="text-xs">Your price (₦) *</Label>
                    <Input
                      id="bid-price"
                      type="number"
                      min={500}
                      placeholder="e.g. 18500"
                      value={bidForm.price}
                      onChange={e => setBidField('price', e.target.value)}
                    />
                    {estimatedEarning > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        You'll earn {formatCurrency(estimatedEarning)} after 20% platform fee
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bid-days" className="text-xs">Delivery (days) *</Label>
                    <Input
                      id="bid-days"
                      type="number"
                      min={1}
                      max={365}
                      placeholder="e.g. 7"
                      value={bidForm.deliveryDays}
                      onChange={e => setBidField('deliveryDays', e.target.value)}
                    />
                  </div>
                </div>

                {/* Live summary */}
                {bidForm.price && bidForm.deliveryDays && (
                  <div className="grid grid-cols-3 gap-3 rounded-xl bg-primary/5 border border-primary/20 p-3">
                    {[
                      { label: 'Your price', value: formatCurrency(budgetNum) },
                      { label: 'Delivery', value: `${bidForm.deliveryDays} days` },
                      { label: "You'll earn", value: formatCurrency(estimatedEarning) },
                    ].map(s => (
                      <div key={s.label} className="text-center">
                        <p className="text-sm font-bold text-foreground">{s.value}</p>
                        <p className="text-[10px] text-muted-foreground">{s.label}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="bid-proposal" className="text-xs">
                    Your proposal * <span className="text-muted-foreground">(min 50 characters)</span>
                  </Label>
                  <Textarea
                    id="bid-proposal"
                    placeholder="Describe your approach, relevant experience, and why you're the best fit for this project. Mention similar projects you've done."
                    rows={5}
                    value={bidForm.proposal}
                    onChange={e => setBidField('proposal', e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground text-right">
                    {bidForm.proposal.length} / 2000
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bid-sample" className="text-xs">
                    Sample work link <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="bid-sample"
                    type="url"
                    placeholder="https://drive.google.com/… or GitHub link"
                    value={bidForm.sampleUrl}
                    onChange={e => setBidField('sampleUrl', e.target.value)}
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={
                      submitting ||
                      !bidForm.price ||
                      !bidForm.deliveryDays ||
                      bidForm.proposal.length < 50
                    }
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {submitting ? 'Submitting…' : 'Submit bid'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowBidForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            {/* Bids list */}
            {bids.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
                <p className="text-sm text-muted-foreground">No bids yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {isBuyer ? 'Wait for creators to submit proposals.' : 'Be the first to submit a bid!'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bids.map(bid => (
                  <div key={bid.id} className="rounded-xl border bg-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <CreatorAvatar
                          user={bid.creator?.user}
                          creatorId={bid.creatorId}
                          isVerified={bid.creator?.isVerified}
                          size="md"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium text-foreground">
                              {bid.creator?.user?.firstName} {bid.creator?.user?.lastName}
                            </p>
                            {bid.creator?.isVerified && (
                              <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-px">
                                Verified
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            ⭐ {bid.creator?.averageRating || 0} · {bid.creator?.completedOrders || 0} orders
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-base font-bold text-foreground">{formatCurrency(bid.price)}</p>
                        <p className="text-xs text-muted-foreground">{bid.deliveryDays} day delivery</p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {bid.proposal}
                    </p>

                    {isBuyer && request.status === 'OPEN' && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => acceptBid(bid.id)}
                          disabled={acceptingBid && selectedBidId === bid.id}
                        >
                          {acceptingBid && selectedBidId === bid.id ? (
                            <>
                              <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                              Processing…
                            </>
                          ) : (
                            'Accept this bid →'
                          )}
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/projecthub/creators/${bid.creatorId}`}>
                            View profile
                          </Link>
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="space-y-4 lg:sticky lg:top-20">
          {/* Budget & deadline */}
          <div className="rounded-xl border bg-card p-5 space-y-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Budget</p>
              <p className="text-2xl font-bold text-foreground">{formatCurrency(request.budget)}</p>
            </div>
            <Separator />
            <div className="space-y-2.5">
              {[
                { label: 'Deadline', value: `${deadlineDays} days left`, urgent: isUrgent },
                { label: 'Category', value: request.category },
                { label: 'Level', value: request.institutionLevel ?? 'Not specified' },
                { label: 'Active bids', value: `${bids.length}` },
              ].map(r => (
                <div key={r.label} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className={cn('font-medium text-foreground', r.urgent && 'text-rose-600')}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          {canBid && !bidSubmitted && (
            <Button className="w-full" onClick={() => setShowBidForm(true)}>
              Submit a bid
            </Button>
          )}

          {bidSubmitted && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-emerald-800">Bid submitted</p>
              <p className="text-xs text-emerald-700 mt-1">Waiting for buyer's decision</p>
            </div>
          )}

          {!isAuthenticated && (
            <Button className="w-full" asChild>
              <Link href={`/login?redirect=/projecthub/requests/${params.id}`}>
                Sign in to submit a bid
              </Link>
            </Button>
          )}

          {/* Info */}
          <div className="rounded-xl bg-muted/40 border p-4 space-y-2 text-xs text-muted-foreground">
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-emerald-500" />
              <span>Payments are held in escrow until you deliver and the buyer approves</span>
            </div>
            <div className="flex items-start gap-2">
              <Info className="h-3.5 w-3.5 flex-shrink-0 mt-0.5 text-blue-500" />
              <span>All communication happens inside the platform — no external contact sharing allowed</span>
            </div>
          </div>

          {/* Also post a request */}
          <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-center">
            <p className="text-xs text-muted-foreground mb-2">Have a project idea similar to this?</p>
            <Link
              href={`/projecthub/requests/new?topic=${encodeURIComponent(request.title)}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Post your own request →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}