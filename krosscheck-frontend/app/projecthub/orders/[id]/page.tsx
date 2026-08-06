// /src/app/projecthub/orders/[id]/page.tsx

'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronRight, CheckCircle2, RefreshCw, AlertTriangle,
  Send, Paperclip, Download, FileText, Package,
  Clock, ShieldCheck, Info, Check, X, Loader2,
  CreditCard, Wallet, ArrowRight, Plus, // ✅ Added Plus icon
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Textarea } from '@/components/system/textarea'
import { Separator } from '@/components/system/separator'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { cn, formatCurrency, daysUntil, timeAgo } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import type { HubOrder, HubMilestone, ProjectMessage } from '@/lib/services/projecthub.service'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import { Input } from '@/components/ui/input' // ✅ Add this import
import { Label } from '@/components/ui/label' // ✅ Add this import

// ─── Status Badge ──────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'Awaiting payment', className: 'bg-muted text-muted-foreground border-border' },
    IN_PROGRESS: { label: 'In progress', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    SUBMITTED: { label: 'Awaiting review', className: 'bg-violet-50 text-violet-700 border-violet-200' },
    REVISION: { label: 'Revision', className: 'bg-amber-50 text-amber-700 border-amber-200' },
    COMPLETED: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    DISPUTED: { label: 'Disputed', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    CANCELLED: { label: 'Cancelled', className: 'bg-muted text-muted-foreground border-border' },
    REFUNDED: { label: 'Refunded', className: 'bg-muted text-muted-foreground border-border' },
  }
  const c = cfg[status] ?? { label: status, className: 'bg-muted text-muted-foreground border-border' }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', c.className)}>
      {c.label}
    </span>
  )
}


// ─── Milestone List ───────────────────────────────────────────
interface MilestoneListProps {
  milestones: HubMilestone[]
  isBuyer: boolean
  isCreator: boolean
  orderId: string
  orderStatus: string
  onMilestoneComplete: () => void
  completingId: string | null
  setCompletingId: (id: string | null) => void
  setShowMilestoneModal: (show: boolean) => void  // ✅ ADD THIS
}

function MilestoneList({
  milestones,
  isBuyer,
  isCreator,
  orderId,
  orderStatus,
  onMilestoneComplete,
  completingId,
  setCompletingId,
  setShowMilestoneModal
}: MilestoneListProps) {
  const handleComplete = async (milestoneId: string) => {
    setCompletingId(milestoneId)
    try {
      await projecthubService.orders.completeMilestone(orderId, milestoneId)
      onMilestoneComplete()
    } catch (error) {
      console.error('Failed to complete milestone:', error)
      alert('Failed to complete milestone. Please try again.')
    } finally {
      setCompletingId(null)
    }
  }

  if (!milestones || milestones.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-xs text-muted-foreground">No milestones set for this order.</p>
        {isBuyer && (orderStatus === 'IN_PROGRESS' || orderStatus === 'PENDING') && (
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => setShowMilestoneModal(true)}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add first milestone
          </Button>
        )}
      </div>
    )
  }

  // Find the first incomplete milestone (the one the creator should work on next)
  const firstIncompleteIndex = milestones.findIndex(m => !m.isCompleted)
  const hasIncomplete = firstIncompleteIndex !== -1

  return (
    <div className="space-y-0">
      {milestones.map((m, i) => {
        const isFirstIncomplete = i === firstIncompleteIndex
        const canComplete = isCreator && !m.isCompleted && orderStatus === 'IN_PROGRESS' && isFirstIncomplete
        const isCompleted = m.isCompleted

        return (
          <div key={m.id} className="flex gap-3">
            {/* Timeline line */}
            <div className="flex flex-col items-center">
              <div className={cn(
                'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                isCompleted
                  ? 'border-emerald-500 bg-emerald-500'
                  : isFirstIncomplete && !isCompleted
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-background',
              )}>
                {isCompleted ? (
                  <Check className="h-2.5 w-2.5 text-white" />
                ) : isFirstIncomplete && !isCompleted ? (
                  <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                ) : null}
              </div>
              {i < milestones.length - 1 && (
                <div className={cn(
                  'w-px flex-1 my-1',
                  isCompleted ? 'bg-emerald-200' : 'bg-border'
                )} style={{ minHeight: 20 }} />
              )}
            </div>

            {/* Content */}
            <div className="pb-4 min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className={cn(
                      'text-xs font-medium leading-snug',
                      isCompleted ? 'text-muted-foreground line-through' : 'text-foreground'
                    )}>
                      {m.title}
                    </p>
                    {isCompleted && (
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                        Done
                      </span>
                    )}
                    {isFirstIncomplete && !isCompleted && isCreator && (
                      <span className="text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded-full animate-pulse">
                        In progress
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {isCompleted
                      ? `Completed ${timeAgo(m.completedAt!)}`
                      : m.dueDate
                        ? `Due in ${daysUntil(m.dueDate)}d`
                        : 'Pending'}
                  </p>
                  {m.description && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">{m.description}</p>
                  )}
                </div>

                {/* ✅ Creator: Mark Complete button (only on first incomplete) */}
                {canComplete && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs flex-shrink-0 bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                    onClick={() => handleComplete(m.id)}
                    disabled={completingId === m.id}
                  >
                    {completingId === m.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Mark done
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )
      })}

      {/* Show progress summary */}
      <div className="mt-2 pt-2 border-t border-border/50">
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>
            {milestones.filter(m => m.isCompleted).length} of {milestones.length} complete
          </span>
          {hasIncomplete && isCreator && (
            <span className="text-primary">Next: {milestones[firstIncompleteIndex]?.title}</span>
          )}
          {!hasIncomplete && (
            <span className="text-emerald-600">🎉 All milestones complete!</span>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────
export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  const [order, setOrder] = useState<HubOrder | null>(null)
  const [messages, setMessages] = useState<ProjectMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [contactWarn, setContactWarn] = useState(false)
  const [sending, setSending] = useState(false)
  const [initiatingPayment, setInitiatingPayment] = useState(false)
  const [completingMilestone, setCompletingMilestone] = useState<string | null>(null)

  // Milestone modal states
  const [showMilestoneModal, setShowMilestoneModal] = useState(false)
  const [milestoneTitle, setMilestoneTitle] = useState('')
  const [milestoneDescription, setMilestoneDescription] = useState('')
  const [milestoneDueDate, setMilestoneDueDate] = useState('')
  const [addingMilestone, setAddingMilestone] = useState(false)

  // Modal states
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRevisionModal, setShowRevisionModal] = useState(false)
  const [showDisputeModal, setShowDisputeModal] = useState(false)
  const [revisionReason, setRevisionReason] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const [disputeEvidence, setDisputeEvidence] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/orders/' + params.id)
    }
  }, [isAuthenticated, isLoading, router, params.id])

  // Load order data
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchOrder = async () => {
      try {
        setLoading(true)
        setError(null)

        const orderData = await projecthubService.orders.getOne(params.id)
        setOrder(orderData)

        // Load messages if thread exists
        if (orderData.threadId) {
          try {
            const msgData = await projecthubService.messages.list(params.id)
            setMessages(msgData.messages)
          } catch (msgErr) {
            console.error('Failed to load messages:', msgErr)
            // Don't fail the whole page for messages
          }
        }

      } catch (err: any) {
        console.error('Failed to fetch order:', err)
        setError(err.response?.data?.message || 'Failed to load order')
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
  }, [params.id, isAuthenticated])

  // Refresh order data
  const refreshOrder = async () => {
    try {
      const updated = await projecthubService.orders.getOne(params.id)
      setOrder(updated)
    } catch (error) {
      console.error('Failed to refresh order:', error)
    }
  }

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle payment initiation
  const handlePayNow = async () => {
    if (!order) return

    setInitiatingPayment(true)
    try {
      router.push(`/projecthub/checkout?order=${order.id}`)
    } catch (err: any) {
      console.error('Failed to initiate payment:', err)
      alert(err.response?.data?.message || 'Failed to initiate payment. Please try again.')
      setInitiatingPayment(false)
    }
  }

  // Handle add milestone
  const handleAddMilestone = async () => {
    if (!order || !milestoneTitle.trim()) return

    setAddingMilestone(true)
    try {
      await projecthubService.orders.createMilestone(order.id, {
        title: milestoneTitle.trim(),
        description: milestoneDescription.trim() || undefined,
        dueDate: milestoneDueDate || undefined,
        order: (order.milestones?.length || 0) + 1,  // ✅ First milestone = 1
      })

      // Refresh order
      await refreshOrder()
      setShowMilestoneModal(false)
      setMilestoneTitle('')
      setMilestoneDescription('')
      setMilestoneDueDate('')
    } catch (error) {
      console.error('Failed to add milestone:', error)
      alert('Failed to add milestone. Please try again.')
    } finally {
      setAddingMilestone(false)
    }
  }

  // Handle message input
  function handleInputChange(val: string) {
    setInput(val)
    const contactPattern = /(\+?234|0)[789]\d{9}|whatsapp|telegram|@gmail|@yahoo|@hotmail|@outlook/i
    setContactWarn(contactPattern.test(val))
  }

  // Send message
  async function sendMessage() {
    if (!input.trim() || contactWarn || sending || !order) return
    setSending(true)
    try {
      const newMsg = await projecthubService.messages.send(
        params.id,
        input.trim(),
        undefined
      )
      setMessages(prev => [...prev, newMsg])
      setInput('')
      setContactWarn(false)
    } catch (err: any) {
      console.error('Failed to send message:', err)
      alert(err.response?.data?.message || 'Failed to send message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  // Approve delivery
  async function approveDelivery() {
    if (!order) return
    setActionLoading(true)
    try {
      await projecthubService.orders.approveDelivery(order.id)
      await refreshOrder()
      setShowApproveModal(false)
    } catch (err: any) {
      console.error('Failed to approve delivery:', err)
      alert(err.response?.data?.message || 'Failed to approve delivery. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  // Request revision
  async function requestRevision() {
    if (!order || revisionReason.length < 10) return
    setActionLoading(true)
    try {
      await projecthubService.orders.requestRevision(order.id, revisionReason)
      await refreshOrder()
      setShowRevisionModal(false)
      setRevisionReason('')
    } catch (err: any) {
      console.error('Failed to request revision:', err)
      alert(err.response?.data?.message || 'Failed to request revision. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  // Raise dispute
  async function raiseDispute() {
    if (!order || disputeReason.length < 20) return
    setActionLoading(true)
    try {
      await projecthubService.orders.createDispute(order.id, {
        reason: 'Delivery issue',
        description: disputeReason,
        evidence: disputeEvidence ? [disputeEvidence] : [],
      })
      await refreshOrder()
      setShowDisputeModal(false)
      setDisputeReason('')
      setDisputeEvidence('')
    } catch (err: any) {
      console.error('Failed to raise dispute:', err)
      alert(err.response?.data?.message || 'Failed to raise dispute. Please try again.')
    } finally {
      setActionLoading(false)
    }
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading order...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state
  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Order not found</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'The order you\'re looking for doesn\'t exist.'}</p>
        <Button asChild>
          <Link href="/projecthub/orders">Back to orders</Link>
        </Button>
      </div>
    )
  }

  const deadlineDays = order.deadline ? daysUntil(order.deadline) : 0
  const isUrgent = deadlineDays <= 2 && !['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status)
  const isBuyer = order.buyerId === user?.id
  const isCreator = order.creatorId === user?.id
  const needsPayment = order.status === 'PENDING' && isBuyer

  // Get order title
  const title = order.project?.title || order.request?.title || `Order ${order.id.slice(0, 8)}`

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub/orders" className="hover:text-foreground">My orders</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">{title}</span>
      </nav>

      {/* Page header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-foreground leading-snug">{title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={order.status} />
            <span className="text-xs text-muted-foreground">
              Order #{order.id.slice(-6).toUpperCase()} · Started {timeAgo(order.createdAt)}
            </span>
          </div>
        </div>
        <span className="text-lg font-bold text-foreground flex-shrink-0">{formatCurrency(order.agreedPrice)}</span>
      </div>

      {/* Payment Banner */}
      {needsPayment && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CreditCard className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800">Payment required</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Complete your payment of {formatCurrency(order.agreedPrice)} to start the project.
                Your money will be held in escrow until you approve the delivery.
              </p>
            </div>
          </div>
          <Button
            className="flex-shrink-0 bg-amber-600 hover:bg-amber-700 text-white"
            onClick={handlePayNow}
            disabled={initiatingPayment}
          >
            {initiatingPayment ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <CreditCard className="h-4 w-4 mr-2" />
            )}
            Pay now
          </Button>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

        {/* ── Sidebar ── */}
        <div className="space-y-4 order-2 lg:order-1">

          {/* Creator Info */}
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Creator</p>
            <div className="flex items-center gap-3">
              <CreatorAvatar
                user={order.creator?.user}
                creatorId={order.creatorId}
                isVerified={order.creator?.isVerified}
                size="lg"
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {order.creator?.user?.firstName || 'Creator'} {order.creator?.user?.lastName || ''}
                </p>
                <p className="text-xs text-muted-foreground">
                  ⭐ {order.creator?.averageRating || 0} · {order.creator?.completedOrders || 0} orders
                </p>
              </div>
            </div>
          </div>

          {/* Milestones */}
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Milestones</p>
              <span className="text-xs text-muted-foreground">
                {order.milestones?.filter(m => m.isCompleted).length || 0}/{order.milestones?.length || 0}
              </span>
            </div>

            {/* Progress bar */}
            <div className="h-1.5 rounded-full bg-muted mb-4 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{
                  width: `${order.milestones && order.milestones.length > 0
                    ? (order.milestones.filter(m => m.isCompleted).length / order.milestones.length) * 100
                    : 0}%`
                }}
              />
            </div>

            <MilestoneList
              milestones={order.milestones || []}
              isBuyer={isBuyer}
              isCreator={isCreator}
              orderId={order.id}
              orderStatus={order.status}
              onMilestoneComplete={refreshOrder}
              completingId={completingMilestone}
              setCompletingId={setCompletingMilestone}
              setShowMilestoneModal={setShowMilestoneModal}  // ✅ PASS THIS
            />

            {/* Add milestone button - only for buyer when order is active */}
            {/* {isBuyer && (order.status === 'IN_PROGRESS' || order.status === 'PENDING') && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-3"
                onClick={() => setShowMilestoneModal(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add milestone
              </Button>
            )} */}
          </div>

          {/* Order info */}
          <div className="rounded-xl border bg-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</p>
            {[
              { label: 'Amount', value: formatCurrency(order.agreedPrice) },
              { label: 'Platform fee', value: formatCurrency(order.platformFee) },
              { label: 'Creator earns', value: formatCurrency(order.creatorShare) },
              { label: 'Escrow', value: order.payment?.status === 'HELD' ? '✓ Held securely' : order.payment?.status || 'Not initiated', className: 'text-emerald-600' },
              { label: 'Revisions left', value: `${order.maxRevisions - order.revisionCount} of ${order.maxRevisions}` },
              {
                label: 'Deadline',
                value: isUrgent ? `${deadlineDays}d left` : deadlineDays > 0 ? `${deadlineDays} days` : 'Past due',
                className: isUrgent ? 'text-rose-600 font-medium' : undefined,
              },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{row.label}</span>
                <span className={cn('font-medium text-foreground', row.className)}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Payment Action Button */}
          {needsPayment && (
            <Button
              className="w-full gap-2"
              size="lg"
              onClick={handlePayNow}
              disabled={initiatingPayment}
            >
              {initiatingPayment ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              Pay {formatCurrency(order.agreedPrice)}
            </Button>
          )}

          {/* Other action buttons */}
          <div className="space-y-2">
            {isBuyer && order.status === 'SUBMITTED' && (
              <>
                <Button
                  className="w-full gap-2"
                  onClick={() => setShowApproveModal(true)}
                  disabled={actionLoading}
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve delivery
                </Button>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setShowRevisionModal(true)}
                  disabled={actionLoading}
                >
                  <RefreshCw className="h-4 w-4" /> Request revision
                </Button>
              </>
            )}

            {['IN_PROGRESS', 'SUBMITTED'].includes(order.status) && (
              <Button
                variant="outline"
                className="w-full gap-2 text-rose-600 hover:text-rose-600 border-rose-200 hover:bg-rose-50"
                onClick={() => setShowDisputeModal(true)}
                disabled={actionLoading}
              >
                <AlertTriangle className="h-4 w-4" /> Raise dispute
              </Button>
            )}

            {order.status === 'COMPLETED' && order.projectId && (
              <Button className="w-full gap-2" asChild>
                <Link href={`/projecthub/orders/${order.id}/download`}>
                  <Download className="h-4 w-4" /> Download files
                </Link>
              </Button>
            )}

            {isCreator && order.status === 'IN_PROGRESS' && (
              <Button className="w-full gap-2" asChild>
                <Link href={`/projecthub/orders/${order.id}/deliver`}>
                  <Package className="h-4 w-4" /> Submit deliverable
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* ── Project Room (Chat) ── */}
        <div className="lg:col-span-2 order-1 lg:order-2 rounded-xl border bg-card overflow-hidden flex flex-col" style={{ minHeight: 520 }}>
          {/* Chat header */}
          <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
            <div>
              <p className="text-sm font-medium text-foreground">Project room</p>
              <p className="text-xs text-muted-foreground">Private — all messages stay on platform</p>
            </div>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ maxHeight: 400 }}>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground justify-center">
              <div className="h-px flex-1 bg-border" />
              <span>Order started {timeAgo(order.createdAt)}</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <p className="text-sm text-muted-foreground">No messages yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {needsPayment
                    ? 'Complete payment to start the conversation with the creator.'
                    : 'Start the conversation with the creator.'}
                </p>
              </div>
            ) : (
              messages.map(msg => {
                const isOwn = msg.userId === user?.id
                const senderName = isOwn ? 'You' : (msg.user?.firstName || 'Creator')

                return (
                  <div key={msg.id} className={cn('flex gap-2.5', isOwn && 'flex-row-reverse')}>
                    <div className={cn(
                      'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                      isOwn ? 'bg-primary/10 text-primary' : 'bg-violet-100 text-violet-700',
                    )}>
                      {senderName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className={cn('max-w-[75%]', isOwn && 'items-end flex flex-col')}>
                      <div className={cn(
                        'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                        isOwn
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'bg-muted text-foreground rounded-tl-sm',
                      )}>
                        {msg.content}
                      </div>
                      <p className={cn('text-[10px] text-muted-foreground mt-1', isOwn && 'text-right')}>
                        {timeAgo(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          {!['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status) && !needsPayment && (
            <div className="border-t p-3 space-y-2">
              {contactWarn && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
                  <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0" />
                  External contact info (phone numbers, emails, social handles) is not allowed in project rooms.
                </div>
              )}
              <div className="flex items-end gap-2">
                <button
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border hover:bg-muted transition-colors"
                  disabled
                >
                  <Paperclip className="h-4 w-4 text-muted-foreground" />
                </button>
                <Textarea
                  placeholder="Type a message…"
                  value={input}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  rows={2}
                  className="flex-1 min-h-0 resize-none text-sm"
                  disabled={sending || needsPayment}
                />
                <Button
                  size="icon"
                  className="h-9 w-9 flex-shrink-0"
                  onClick={sendMessage}
                  disabled={!input.trim() || contactWarn || sending || needsPayment}
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {needsPayment && (
            <div className="border-t p-4 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-amber-600">
                <CreditCard className="h-4 w-4" />
                <span>Complete payment to start messaging</span>
              </div>
            </div>
          )}

          {['COMPLETED'].includes(order.status) && (
            <div className="border-t p-4 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                <span>Order completed {order.completedAt ? timeAgo(order.completedAt) : ''}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Approve modal ── */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
            <h2 className="text-base font-bold text-foreground mb-2">Approve delivery</h2>
            <p className="text-sm text-muted-foreground mb-5">
              Once you approve, the escrow payment of{' '}
              <strong className="text-foreground">{formatCurrency(order.creatorShare)}</strong> will be
              released to the creator. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                className="flex-1"
                onClick={approveDelivery}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                Confirm approval
              </Button>
              <Button variant="outline" onClick={() => setShowApproveModal(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Revision modal ── */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
            <h2 className="text-base font-bold text-foreground mb-1">Request a revision</h2>
            <p className="text-xs text-muted-foreground mb-4">
              {order.maxRevisions - order.revisionCount} revision{order.maxRevisions - order.revisionCount !== 1 ? 's' : ''} remaining.
            </p>
            <Textarea
              placeholder="Describe what needs to be changed or fixed…"
              rows={4}
              value={revisionReason}
              onChange={e => setRevisionReason(e.target.value)}
              className="mb-4"
            />
            <div className="flex gap-3">
              <Button
                className="flex-1"
                disabled={revisionReason.length < 10 || actionLoading}
                onClick={requestRevision}
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Submit revision request
              </Button>
              <Button variant="outline" onClick={() => setShowRevisionModal(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Dispute modal ── */}
      {showDisputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
            <h2 className="text-base font-bold text-foreground mb-1">Raise a dispute</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Our team will review the case and resolve it fairly. Payment remains in escrow during the dispute.
            </p>
            <Textarea
              placeholder="Describe the issue in detail. Include what was agreed and what was delivered…"
              rows={4}
              value={disputeReason}
              onChange={e => setDisputeReason(e.target.value)}
              className="mb-3"
            />
            <Textarea
              placeholder="Optional: Add any evidence URLs (screenshots, files, etc.)"
              rows={2}
              value={disputeEvidence}
              onChange={e => setDisputeEvidence(e.target.value)}
              className="mb-4"
            />
            <div className="flex gap-3">
              <Button
                className="flex-1 bg-rose-600 hover:bg-rose-700"
                disabled={disputeReason.length < 20 || actionLoading}
                onClick={raiseDispute}
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4 mr-2" />
                )}
                Submit dispute
              </Button>
              <Button variant="outline" onClick={() => setShowDisputeModal(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Milestone Modal ── */}
      {showMilestoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
            <h2 className="text-base font-bold text-foreground mb-4">Add milestone</h2>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="milestone-title">Title <span className="text-destructive">*</span></Label>
                <Input
                  id="milestone-title"
                  placeholder="e.g. Complete chapter 1-2"
                  value={milestoneTitle}
                  onChange={e => setMilestoneTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="milestone-description">Description <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
                <Textarea
                  id="milestone-description"
                  placeholder="Describe what needs to be done..."
                  rows={2}
                  value={milestoneDescription}
                  onChange={e => setMilestoneDescription(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="milestone-due">Due date <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
                <Input
                  id="milestone-due"
                  type="date"
                  value={milestoneDueDate}
                  onChange={e => setMilestoneDueDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                className="flex-1"
                onClick={handleAddMilestone}
                disabled={!milestoneTitle.trim() || addingMilestone}
              >
                {addingMilestone ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Add milestone
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowMilestoneModal(false)
                  setMilestoneTitle('')
                  setMilestoneDescription('')
                  setMilestoneDueDate('')
                }}
                disabled={addingMilestone}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}