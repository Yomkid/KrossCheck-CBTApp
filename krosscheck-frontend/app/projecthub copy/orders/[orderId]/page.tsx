'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
  ChevronRight, CheckCircle2, RefreshCw, AlertTriangle,
  Send, Paperclip, Download, FileText, Package,
  Clock, ShieldCheck, Info, Check, X,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Textarea } from '@/components/system/textarea'
import { Separator } from '@/components/system/separator'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { cn, formatCurrency, daysUntil, timeAgo } from '@/lib/utils/projecthub'

// ─── Mock data ────────────────────────────────────────────────
const MOCK_ORDER = {
  id: 'ord-1',
  title: 'Face Recognition Attendance System with Full BSc Writeup',
  status: 'IN_PROGRESS' as const,
  agreedPrice: 20000,
  platformFee: 4000,
  creatorShare: 16000,
  deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
  createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  revisionCount: 0,
  maxRevisions: 3,
  escrowStatus: 'HELD' as const,
  creator: {
    id: 'c1',
    isVerified: true,
    averageRating: 4.9,
    completedOrders: 34,
    user: { id: 'u1', firstName: 'Adewale', lastName: 'Okonkwo', avatar: null },
  },
  milestones: [
    { id: 'm1', title: 'Chapter 1–2 draft', isCompleted: true, completedAt: new Date(Date.now() - 2 * 86400000).toISOString(), dueDate: null },
    { id: 'm2', title: 'System design complete', isCompleted: true, completedAt: new Date(Date.now() - 1 * 86400000).toISOString(), dueDate: null },
    { id: 'm3', title: 'Chapter 3–5 + full source code', isCompleted: false, completedAt: null, dueDate: new Date(Date.now() + 1 * 86400000).toISOString() },
    { id: 'm4', title: 'Final delivery & documentation', isCompleted: false, completedAt: null, dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
  ],
  deliverables: [] as any[],
}

const MOCK_MESSAGES = [
  {
    id: 'msg1', userId: 'u1', senderName: 'Adewale O.', isCreator: true,
    content: "Hello! I've received your project details. I'll start with chapters 1 and 2 and share the draft by tomorrow. Can you confirm if the school is UNILAG or another institution?",
    createdAt: new Date(Date.now() - 4 * 86400000+ 3600000).toISOString(),
    files: [],
  },
  {
    id: 'msg2', userId: 'u10', senderName: 'You', isCreator: false,
    content: "It's UNILAG, department of Computer Science. The title should be \"Design and Implementation of a Face Recognition-Based Attendance Management System\"",
    createdAt: new Date(Date.now() - 4 * 86400000 + 7200000).toISOString(),
    files: [],
  },
  {
    id: 'msg3', userId: 'u1', senderName: 'Adewale O.', isCreator: true,
    content: 'Got it! Chapters 1 and 2 are done. Please review the draft.',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    files: [
      { name: 'Chapter1_2_draft_v1.pdf', type: 'PDF', size: '1.2 MB' },
    ],
  },
  {
    id: 'msg4', userId: 'u10', senderName: 'You', isCreator: false,
    content: 'Looks great! Please adjust the problem statement in chapter 1 to mention manual attendance specifically. Then continue with the rest.',
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    files: [],
  },
  {
    id: 'msg5', userId: 'u1', senderName: 'Adewale O.', isCreator: true,
    content: "Understood, I'll update that and continue with chapters 3–5 plus the code. Will share by the deadline as planned.",
    createdAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    files: [],
  },
]

const CONTACT_PATTERN = /(\+?234|0)[789]\d{9}|whatsapp|telegram|@gmail|@yahoo/i

// ─── Components ───────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; className: string }> = {
    IN_PROGRESS: { label: 'In progress',     className: 'bg-blue-50 text-blue-700 border-blue-200' },
    SUBMITTED:   { label: 'Awaiting review', className: 'bg-violet-50 text-violet-700 border-violet-200' },
    REVISION:    { label: 'Revision',        className: 'bg-amber-50 text-amber-700 border-amber-200' },
    COMPLETED:   { label: 'Completed',       className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    DISPUTED:    { label: 'Disputed',        className: 'bg-rose-50 text-rose-700 border-rose-200' },
  }
  const c = cfg[status] ?? { label: status, className: 'bg-muted text-muted-foreground border-border' }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', c.className)}>
      {c.label}
    </span>
  )
}

function MilestoneList({ milestones }: { milestones: typeof MOCK_ORDER.milestones }) {
  return (
    <div className="space-y-0">
      {milestones.map((m, i) => (
        <div key={m.id} className="flex gap-3">
          {/* Timeline line */}
          <div className="flex flex-col items-center">
            <div className={cn(
              'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2',
              m.isCompleted
                ? 'border-emerald-500 bg-emerald-500'
                : i === milestones.findIndex(x => !x.isCompleted)
                ? 'border-primary bg-primary/10'
                : 'border-border bg-background',
            )}>
              {m.isCompleted && <Check className="h-2.5 w-2.5 text-white" />}
            </div>
            {i < milestones.length - 1 && (
              <div className={cn('w-px flex-1 my-1', m.isCompleted ? 'bg-emerald-200' : 'bg-border')} style={{ minHeight: 20 }} />
            )}
          </div>

          {/* Content */}
          <div className="pb-4 min-w-0">
            <p className={cn('text-xs font-medium leading-snug', m.isCompleted ? 'text-muted-foreground line-through' : 'text-foreground')}>
              {m.title}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {m.isCompleted
                ? `Done · ${timeAgo(m.completedAt!)}`
                : m.dueDate
                ? `Due in ${daysUntil(m.dueDate)}d`
                : 'Upcoming'}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  const order = MOCK_ORDER
  const [messages, setMessages] = useState(MOCK_MESSAGES)
  const [input, setInput] = useState('')
  const [contactWarn, setContactWarn] = useState(false)
  const [sending, setSending] = useState(false)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRevisionModal, setShowRevisionModal] = useState(false)
  const [showDisputeModal, setShowDisputeModal] = useState(false)
  const [revisionReason, setRevisionReason] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleInputChange(val: string) {
    setInput(val)
    setContactWarn(CONTACT_PATTERN.test(val))
  }

  async function sendMessage() {
    if (!input.trim() || contactWarn || sending) return
    setSending(true)
    const newMsg = {
      id: `msg${Date.now()}`,
      userId: 'u10',
      senderName: 'You',
      isCreator: false,
      content: input.trim(),
      createdAt: new Date().toISOString(),
      files: [],
    }
    setMessages(prev => [...prev, newMsg])
    setInput('')
    setSending(false)
  }

  const deadlineDays = daysUntil(order.deadline)
  const isUrgent = deadlineDays <= 2
  const completedMilestones = order.milestones.filter(m => m.isCompleted).length
  const progress = Math.round((completedMilestones / order.milestones.length) * 100)

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub/orders" className="hover:text-foreground">My orders</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">{order.title}</span>
      </nav>

      {/* Page header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-foreground leading-snug">{order.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={order.status} />
            <span className="text-xs text-muted-foreground">
              Order #{order.id.slice(-6).toUpperCase()} · Started {timeAgo(order.createdAt)}
            </span>
          </div>
        </div>
        <span className="text-lg font-bold text-foreground flex-shrink-0">{formatCurrency(order.agreedPrice)}</span>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

        {/* ── Sidebar ── */}
        <div className="space-y-4 order-2 lg:order-1">

          {/* Creator */}
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Creator</p>
            <div className="flex items-center gap-3">
              <CreatorAvatar
                user={order.creator.user}
                creatorId={order.creator.id}
                isVerified={order.creator.isVerified}
                size="lg"
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {order.creator.user.firstName} {order.creator.user.lastName}
                </p>
                <p className="text-xs text-muted-foreground">
                  ⭐ {order.creator.averageRating} · {order.creator.completedOrders} orders
                </p>
              </div>
            </div>
          </div>

          {/* Milestones */}
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Milestones</p>
              <span className="text-xs text-muted-foreground">{completedMilestones}/{order.milestones.length}</span>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 rounded-full bg-muted mb-4 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <MilestoneList milestones={order.milestones} />
          </div>

          {/* Order info */}
          <div className="rounded-xl border bg-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</p>
            {[
              { label: 'Amount', value: formatCurrency(order.agreedPrice) },
              { label: 'Escrow', value: '✓ Held securely', className: 'text-emerald-600' },
              { label: 'Revisions left', value: `${order.maxRevisions - order.revisionCount} of ${order.maxRevisions}` },
              {
                label: 'Deadline',
                value: isUrgent ? `${deadlineDays}d left` : `${deadlineDays} days`,
                className: isUrgent ? 'text-rose-600 font-medium' : undefined,
              },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{row.label}</span>
                <span className={cn('font-medium text-foreground', row.className)}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div className="space-y-2">
            {order.status === 'SUBMITTED' && (
              <>
                <Button className="w-full gap-2" onClick={() => setShowApproveModal(true)}>
                  <CheckCircle2 className="h-4 w-4" /> Approve delivery
                </Button>
                <Button variant="outline" className="w-full gap-2" onClick={() => setShowRevisionModal(true)}>
                  <RefreshCw className="h-4 w-4" /> Request revision
                </Button>
              </>
            )}
            {['IN_PROGRESS', 'SUBMITTED'].includes(order.status) && (
              <Button
                variant="outline"
                className="w-full gap-2 text-rose-600 hover:text-rose-600 border-rose-200 hover:bg-rose-50"
                onClick={() => setShowDisputeModal(true)}
              >
                <AlertTriangle className="h-4 w-4" /> Raise dispute
              </Button>
            )}
            {order.status === 'COMPLETED' && (
              <Button className="w-full gap-2">
                <Download className="h-4 w-4" /> Download files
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

            {messages.map(msg => (
              <div key={msg.id} className={cn('flex gap-2.5', !msg.isCreator && 'flex-row-reverse')}>
                <div className={cn(
                  'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                  msg.isCreator ? 'bg-violet-100 text-violet-700' : 'bg-primary/10 text-primary',
                )}>
                  {msg.senderName.slice(0, 2).toUpperCase()}
                </div>
                <div className={cn('max-w-[75%]', !msg.isCreator && 'items-end flex flex-col')}>
                  <div className={cn(
                    'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                    msg.isCreator
                      ? 'bg-muted text-foreground rounded-tl-sm'
                      : 'bg-primary text-primary-foreground rounded-tr-sm',
                  )}>
                    {msg.content}
                  </div>

                  {/* File attachments */}
                  {msg.files.map((f: any) => (
                    <div key={f.name} className={cn(
                      'mt-1.5 flex items-center gap-2 rounded-lg border p-2.5 text-xs',
                      msg.isCreator ? 'bg-muted/50' : 'bg-primary/5',
                    )}>
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-primary/10">
                        <FileText className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{f.name}</p>
                        <p className="text-muted-foreground">{f.type} · {f.size}</p>
                      </div>
                      <Download className="h-3.5 w-3.5 text-muted-foreground cursor-pointer hover:text-foreground" />
                    </div>
                  ))}

                  <p className={cn('text-[10px] text-muted-foreground mt-1', !msg.isCreator && 'text-right')}>
                    {timeAgo(msg.createdAt)}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="border-t p-3 space-y-2">
            {contactWarn && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
                <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0" />
                External contact info (phone numbers, emails, social handles) is not allowed in project rooms.
              </div>
            )}
            <div className="flex items-end gap-2">
              <button className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border hover:bg-muted transition-colors">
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
              />
              <Button
                size="icon"
                className="h-9 w-9 flex-shrink-0"
                onClick={sendMessage}
                disabled={!input.trim() || contactWarn || sending}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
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
              <Button className="flex-1" onClick={() => setShowApproveModal(false)}>
                <CheckCircle2 className="h-4 w-4 mr-2" /> Confirm approval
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
              <Button className="flex-1" disabled={revisionReason.length < 10} onClick={() => setShowRevisionModal(false)}>
                <RefreshCw className="h-4 w-4 mr-2" /> Submit revision request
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
              rows={5}
              value={disputeReason}
              onChange={e => setDisputeReason(e.target.value)}
              className="mb-4"
            />
            <div className="flex gap-3">
              <Button
                className="flex-1 bg-rose-600 hover:bg-rose-700"
                disabled={disputeReason.length < 20}
                onClick={() => setShowDisputeModal(false)}
              >
                <AlertTriangle className="h-4 w-4 mr-2" /> Submit dispute
              </Button>
              <Button variant="outline" onClick={() => setShowDisputeModal(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}