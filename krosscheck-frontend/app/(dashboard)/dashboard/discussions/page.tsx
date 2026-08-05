'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  discussionsService, DiscussionForum, DiscussionThread, DiscussionReply,
  VoteType, CreateThreadDto, CreateReplyDto,
} from '@/lib/services/discussions.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/system/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/system/switch'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  MessageSquare, Plus, Search, RefreshCw, Loader2,
  AlertCircle, ArrowLeft, MoreVertical,
  Trash, Pin, Lock, Unlock, ThumbsUp, ThumbsDown,
  Eye, Reply, CheckCircle, MessageCircle, Sparkles, Layers,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'

// ── Helpers ────────────────────────────────────────────────────────────────

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

// A small deterministic hash so each forum/user gets a consistent accent
// without needing extra data from the API.
function hueFor(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  const palette = ['teal', 'rose', 'amber', 'violet', 'sky'] as const
  return palette[hash % palette.length]
}

const ACCENT: Record<string, { ring: string; text: string; bg: string; border: string; solid: string }> = {
  teal: { ring: 'ring-teal-200', text: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200', solid: 'bg-teal-600' },
  rose: { ring: 'ring-rose-200', text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', solid: 'bg-rose-500' },
  amber: { ring: 'ring-amber-200', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', solid: 'bg-amber-500' },
  violet: { ring: 'ring-violet-200', text: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200', solid: 'bg-violet-600' },
  sky: { ring: 'ring-sky-200', text: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200', solid: 'bg-sky-600' },
}

function UserAvatar({ user, size = 'sm' }: {
  user: { firstName?: string; lastName?: string; email: string; avatar?: string }
  size?: 'sm' | 'md'
}) {
  const initials = user.firstName
    ? `${user.firstName[0]}${user.lastName?.[0] ?? ''}`
    : user.email[0].toUpperCase()
  const sz = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'
  const accent = ACCENT[hueFor(user.email)]
  if (user.avatar) {
    return <img src={user.avatar} className={`${sz} rounded-full object-cover ring-2 ring-white shadow-sm`} alt="" />
  }
  return (
    <div className={`${sz} rounded-full ${accent.bg} ${accent.text} ring-2 ring-white shadow-sm flex items-center justify-center shrink-0 font-semibold`}>
      {initials}
    </div>
  )
}

function VotePill({
  count, active, direction, onClick,
}: {
  count: number
  active: boolean
  direction: 'up' | 'down'
  onClick: () => void
}) {
  const Icon = direction === 'up' ? ThumbsUp : ThumbsDown
  const activeClasses = direction === 'up'
    ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
    : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-teal-400 ${
        active ? activeClasses : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {count}
    </button>
  )
}

// ── Reply Tree ─────────────────────────────────────────────────────────────

function ReplyItem({
  reply,
  threadId,
  orgId,
  depth = 0,
  currentUserId,
  onVote,
  onDelete,
  onMarkAccepted,
  onReplyPosted,
}: {
  reply: DiscussionReply
  threadId: string
  orgId: string
  depth?: number
  currentUserId?: string
  onVote: (replyId: string, type: VoteType | null) => void
  onDelete: (replyId: string) => void
  onMarkAccepted: (replyId: string, accepted: boolean) => void
  onReplyPosted: () => void
}) {
  const [showReply, setShowReply] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSubmitReply = async () => {
    if (!replyContent.trim() || !orgId) return
    setSubmitting(true)
    try {
      await discussionsService.createReply(threadId, orgId, {
        content: replyContent.trim(),
        parentId: reply.id,
      })
      setReplyContent('')
      setShowReply(false)
      toast({ title: 'Reply posted' })
      onReplyPosted()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const isOwn = currentUserId === reply.userId
  const maxDepth = 3

  return (
    <div className={depth > 0 ? 'relative ml-4 pl-5 border-l-2 border-teal-100' : ''}>
      {depth > 0 && (
        <span className="absolute -left-[7px] top-5 h-3 w-3 rounded-full bg-teal-200 ring-4 ring-white" />
      )}

      <div className={`group rounded-xl px-3 py-3 transition-colors ${
        reply.isAccepted ? 'bg-emerald-50/70 ring-1 ring-emerald-200' : 'hover:bg-gray-50'
      }`}>
        <div className="flex items-start gap-3">
          <UserAvatar user={reply.user} size="sm" />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-semibold text-gray-900">
                {reply.user.firstName
                  ? `${reply.user.firstName} ${reply.user.lastName ?? ''}`
                  : reply.user.email}
              </span>
              <span className="text-xs text-gray-400">{timeAgo(reply.createdAt)}</span>
              {reply.isAccepted && (
                <Badge className="text-xs bg-emerald-600 hover:bg-emerald-600 text-white border-0">
                  <CheckCircle className="h-3 w-3 mr-1" /> Best answer
                </Badge>
              )}
            </div>

            <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">{reply.content}</p>

            {/* Reply actions */}
            <div className="flex items-center gap-1.5 mt-2.5">
              <VotePill
                count={reply.upvoteCount}
                active={reply.userVote === VoteType.UPVOTE}
                direction="up"
                onClick={() => onVote(reply.id, reply.userVote === VoteType.UPVOTE ? null : VoteType.UPVOTE)}
              />
              <VotePill
                count={reply.downvoteCount}
                active={reply.userVote === VoteType.DOWNVOTE}
                direction="down"
                onClick={() => onVote(reply.id, reply.userVote === VoteType.DOWNVOTE ? null : VoteType.DOWNVOTE)}
              />
              {depth < maxDepth && (
                <button
                  onClick={() => setShowReply(!showReply)}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-gray-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
                >
                  <Reply className="h-3.5 w-3.5" /> Reply
                </button>
              )}

              {isOwn && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="ml-auto rounded-full p-1.5 text-gray-300 hover:text-gray-600 hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      onClick={() => onMarkAccepted(reply.id, !reply.isAccepted)}
                      className="cursor-pointer text-xs"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-2" />
                      {reply.isAccepted ? 'Unmark' : 'Mark'} as best answer
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onDelete(reply.id)}
                      className="text-red-600 cursor-pointer text-xs"
                    >
                      <Trash className="h-3.5 w-3.5 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Nested reply input */}
            {showReply && (
              <div className="mt-3 space-y-2 rounded-lg bg-gray-50 p-2.5">
                <Textarea
                  placeholder={`Reply to ${reply.user.firstName ?? reply.user.email}…`}
                  value={replyContent}
                  onChange={e => setReplyContent(e.target.value)}
                  rows={2}
                  className="resize-none text-sm bg-white"
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 text-xs bg-teal-600 hover:bg-teal-700"
                    onClick={handleSubmitReply}
                    disabled={submitting || !replyContent.trim()}
                  >
                    {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Post Reply'}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowReply(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Children */}
      {reply.children && reply.children.length > 0 && (
        <div className="space-y-1">
          {reply.children.map(child => (
            <ReplyItem
              key={child.id}
              reply={child}
              threadId={threadId}
              orgId={orgId}
              depth={depth + 1}
              currentUserId={currentUserId}
              onVote={onVote}
              onDelete={onDelete}
              onMarkAccepted={onMarkAccepted}
              onReplyPosted={onReplyPosted}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── View: Thread Detail ────────────────────────────────────────────────────

function ThreadView({
  thread,
  orgId,
  currentUserId,
  onBack,
  onRefresh,
}: {
  thread: DiscussionThread
  orgId: string
  currentUserId?: string
  onBack: () => void
  onRefresh: () => void
}) {
  const { toast } = useToast()
  const [replies, setReplies] = useState<DiscussionReply[]>([])
  const [loading, setLoading] = useState(true)
  const [replyContent, setReplyContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localThread, setLocalThread] = useState(thread)

  const fetchReplies = async () => {
    setLoading(true)
    try {
      const data = await discussionsService.getThreadReplies(thread.id, orgId)
      setReplies(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReplies() }, [thread.id])

  const handleSubmitReply = async () => {
    if (!replyContent.trim()) return
    setSubmitting(true)
    try {
      await discussionsService.createReply(thread.id, orgId, { content: replyContent.trim() })
      setReplyContent('')
      toast({ title: 'Reply posted' })
      fetchReplies()
      onRefresh()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleVoteThread = async (type: VoteType | null) => {
    try {
      if (type === null) {
        await discussionsService.removeThreadVote(thread.id, orgId)
      } else {
        await discussionsService.voteThread(thread.id, orgId, type)
      }
      onRefresh()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handleVoteReply = async (replyId: string, type: VoteType | null) => {
    try {
      if (type === null) {
        await discussionsService.removeReplyVote(replyId, orgId)
      } else {
        await discussionsService.voteReply(replyId, orgId, type)
      }
      fetchReplies()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handleDeleteReply = async (replyId: string) => {
    if (!confirm('Delete this reply?')) return
    try {
      await discussionsService.deleteReply(replyId, orgId)
      toast({ title: 'Reply deleted' })
      fetchReplies()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handleMarkAccepted = async (replyId: string, accepted: boolean) => {
    try {
      await discussionsService.updateReply(replyId, orgId, { isAccepted: accepted })
      fetchReplies()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handlePinToggle = async () => {
    try {
      await discussionsService.updateThread(thread.id, orgId, { isPinned: !localThread.isPinned })
      setLocalThread(p => ({ ...p, isPinned: !p.isPinned }))
      onRefresh()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handleLockToggle = async () => {
    try {
      await discussionsService.updateThread(thread.id, orgId, { isLocked: !localThread.isLocked })
      setLocalThread(p => ({ ...p, isLocked: !p.isLocked }))
      onRefresh()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const handleDeleteThread = async () => {
    if (!confirm('Delete this thread and ALL replies? This cannot be undone.')) return
    try {
      await discussionsService.deleteThread(thread.id, orgId)
      toast({ title: 'Thread deleted' })
      onBack()
      onRefresh()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  const isOwn = currentUserId === thread.userId

  return (
    <div className="space-y-4 pb-24 lg:pb-4">

      {/* Thread header */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-teal-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to threads
      </button>

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            {localThread.isPinned && (
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                <Pin className="h-3 w-3 mr-1" /> Pinned
              </Badge>
            )}
            {localThread.isLocked && (
              <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                <Lock className="h-3 w-3 mr-1" /> Locked
              </Badge>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight leading-snug break-words">
            {localThread.title}
          </h2>
        </div>

        {isOwn && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-9 w-9 p-0 shrink-0 rounded-full hover:bg-gray-100">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handlePinToggle} className="cursor-pointer text-sm">
                <Pin className="h-4 w-4 mr-2" />
                {localThread.isPinned ? 'Unpin' : 'Pin'} thread
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLockToggle} className="cursor-pointer text-sm">
                {localThread.isLocked
                  ? <><Unlock className="h-4 w-4 mr-2" /> Unlock thread</>
                  : <><Lock className="h-4 w-4 mr-2" /> Lock thread</>}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleDeleteThread} className="cursor-pointer text-sm text-red-600">
                <Trash className="h-4 w-4 mr-2" /> Delete thread
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Thread body */}
      <Card className="border-0 shadow-sm ring-1 ring-gray-100 rounded-2xl overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <UserAvatar user={localThread.user} size="md" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="text-sm font-semibold text-gray-900">
                  {localThread.user.firstName
                    ? `${localThread.user.firstName} ${localThread.user.lastName ?? ''}`
                    : localThread.user.email}
                </span>
                <span className="text-xs text-gray-400">{timeAgo(localThread.createdAt)}</span>
                {localThread.userId === currentUserId && (
                  <Badge variant="outline" className="text-xs bg-teal-50 text-teal-700 border-teal-200">Author</Badge>
                )}
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{localThread.content}</p>

              {/* Thread vote + stats */}
              <div className="flex items-center gap-2 mt-4 flex-wrap">
                <VotePill
                  count={localThread.upvoteCount}
                  active={localThread.userVote === VoteType.UPVOTE}
                  direction="up"
                  onClick={() => handleVoteThread(localThread.userVote === VoteType.UPVOTE ? null : VoteType.UPVOTE)}
                />
                <VotePill
                  count={localThread.downvoteCount}
                  active={localThread.userVote === VoteType.DOWNVOTE}
                  direction="down"
                  onClick={() => handleVoteThread(localThread.userVote === VoteType.DOWNVOTE ? null : VoteType.DOWNVOTE)}
                />
                <span className="h-4 w-px bg-gray-200 mx-1" />
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Eye className="h-3.5 w-3.5" /> {localThread.viewCount} views
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <MessageCircle className="h-3.5 w-3.5" /> {replies.length} replies
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Replies */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1 mb-2 flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5" /> {replies.length ? `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}` : 'Replies'}
        </p>
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : replies.length === 0 ? (
          <div className="text-center py-10 text-gray-400 rounded-2xl border-2 border-dashed border-gray-200">
            <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No replies yet. Be the first to reply!</p>
          </div>
        ) : (
          <div className="space-y-1">
            {replies.map(reply => (
              <ReplyItem
                key={reply.id}
                reply={reply}
                threadId={thread.id}
                orgId={orgId}
                currentUserId={currentUserId}
                onVote={handleVoteReply}
                onDelete={handleDeleteReply}
                onMarkAccepted={handleMarkAccepted}
                onReplyPosted={fetchReplies}
              />
            ))}
          </div>
        )}
      </div>

      {/* Reply composer — sticky on mobile so it's always reachable */}
      {!localThread.isLocked ? (
        <div className="fixed bottom-0 left-0 right-0 z-20 lg:static lg:z-auto">
          <div className="bg-white/95 backdrop-blur border-t border-gray-100 lg:border-0 lg:bg-transparent lg:backdrop-blur-none p-3 sm:p-4 lg:p-0">
            <Card className="border-0 shadow-sm ring-1 ring-gray-100 rounded-2xl lg:shadow-sm">
              <CardContent className="p-3 sm:p-4 space-y-2.5">
                <Label className="text-sm font-medium text-gray-700">Post a reply</Label>
                <Textarea
                  placeholder="Share your thoughts…"
                  value={replyContent}
                  onChange={e => setReplyContent(e.target.value)}
                  rows={2}
                  className="resize-none text-sm"
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    className="bg-teal-600 hover:bg-teal-700 rounded-full px-4"
                    onClick={handleSubmitReply}
                    disabled={submitting || !replyContent.trim()}
                  >
                    {submitting
                      ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Posting…</>
                      : <><Reply className="h-3.5 w-3.5 mr-1.5" /> Post Reply</>}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-100 rounded-xl text-xs text-orange-700">
          <Lock className="h-4 w-4 shrink-0" />
          This thread is locked. No new replies can be posted.
        </div>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function DiscussionsPage() {
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()

  // Forum creation is deliberately restricted to staff for now: the system
  // seeds/owns the forums and everyone else just participates in them.
  // Swap this for your real permission check (e.g. a `discussion:create_forum`
  // permission or membership role) once that's wired up on the frontend.
  const canManageForums = Boolean(
    (user as any)?.role === 'ADMIN' ||
    (user as any)?.role === 'INSTRUCTOR' ||
    (user as any)?.roles?.includes?.('ADMIN') ||
    (user as any)?.isInstructor
  )

  const [forums, setForums] = useState<DiscussionForum[]>([])
  const [selectedForum, setSelectedForum] = useState<DiscussionForum | null>(null)
  const [threads, setThreads] = useState<DiscussionThread[]>([])
  const [selectedThread, setSelectedThread] = useState<DiscussionThread | null>(null)
  const [loading, setLoading] = useState(true)
  const [threadsLoading, setThreadsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [createForumOpen, setCreateForumOpen] = useState(false)
  const [createThreadOpen, setCreateThreadOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Forum form
  const [forumName, setForumName] = useState('')
  const [forumDesc, setForumDesc] = useState('')
  const [forumCourseId, setForumCourseId] = useState('')
  const [forumLocked, setForumLocked] = useState(false)

  // Thread form
  const [threadTitle, setThreadTitle] = useState('')
  const [threadContent, setThreadContent] = useState('')
  const [threadErrors, setThreadErrors] = useState<Record<string, string>>({})

  // Fetch forums
  const fetchForums = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      const data = await discussionsService.listForums(activeOrg.id)
      const list = Array.isArray(data) ? data : []
      setForums(list)
      setSelectedForum(prev => prev ?? list[0] ?? null)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load forums')
    } finally {
      setLoading(false)
    }
  }

  // Fetch threads
  const fetchThreads = async () => {
    if (!selectedForum || !activeOrg?.id) return
    setThreadsLoading(true)
    try {
      const data = await discussionsService.listThreads(activeOrg.id, {
        search: search || undefined,
      })
      const list = Array.isArray(data) ? data : []
      setThreads(list.filter((t: DiscussionThread) => t.forumId === selectedForum.id))
    } catch (err: any) {
      console.error('Failed to load threads:', err)
      setThreads([])
    } finally {
      setThreadsLoading(false)
    }
  }

  useEffect(() => { fetchForums() }, [activeOrg?.id, retryCount])
  useEffect(() => { fetchThreads() }, [selectedForum, search])

  // Create forum
  const handleCreateForum = async () => {
    if (!activeOrg?.id || !forumName.trim()) return
    setSaving(true)
    try {
      await discussionsService.createForum(activeOrg.id, {
        name: forumName.trim(),
        description: forumDesc.trim() || undefined,
        courseId: forumCourseId.trim() || undefined,
        isLocked: forumLocked,
      })
      toast({ title: 'Forum created' })
      setCreateForumOpen(false)
      setForumName('')
      setForumDesc('')
      setForumCourseId('')
      setForumLocked(false)
      fetchForums()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  // Create thread
  const handleCreateThread = async () => {
    const e: Record<string, string> = {}
    if (!threadTitle.trim()) e.title = 'Title is required'
    if (!threadContent.trim()) e.content = 'Content is required'
    setThreadErrors(e)
    if (Object.keys(e).length > 0) return
    if (!activeOrg?.id || !selectedForum) return

    setSaving(true)
    try {
      await discussionsService.createThread(selectedForum.id, activeOrg.id, {
        title: threadTitle.trim(),
        content: threadContent.trim(),
      })
      toast({ title: 'Thread posted' })
      setCreateThreadOpen(false)
      setThreadTitle('')
      setThreadContent('')
      fetchThreads()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
        <Skeleton className="h-9 w-56 rounded-lg" />
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[260px_1fr] lg:gap-6">
          <div className="flex gap-2 overflow-x-auto lg:flex-col">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-40 lg:w-full shrink-0 rounded-xl" />)}
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/40 via-white to-white">
      <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-5">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-teal-600 flex items-center justify-center shadow-sm shadow-teal-600/20 shrink-0">
              <MessageSquare className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">Discussions</h1>
              <p className="text-sm text-gray-500">Forums and community threads</p>
            </div>
          </div>
          {canManageForums && (
            <Button
              size="sm"
              className="bg-teal-600 hover:bg-teal-700 rounded-full w-full sm:w-auto shadow-sm"
              onClick={() => setCreateForumOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1" /> New Forum
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[260px_1fr] lg:gap-6 lg:items-start">

          {/* Forum "binder tab" selector — horizontal scroll on mobile, vertical rail on desktop */}
          <div className="space-y-2 lg:sticky lg:top-4">
            <p className="hidden lg:block text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">Forums</p>

            {forums.length === 0 ? (
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center">
                <MessageSquare className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-500">
                  {canManageForums ? 'No forums yet' : 'No forums have been set up yet — check back soon'}
                </p>
                {canManageForums && (
                  <Button size="sm" variant="ghost" className="mt-2 text-xs text-teal-700" onClick={() => setCreateForumOpen(true)}>
                    Create one
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 lg:flex-col lg:overflow-visible lg:pb-0 lg:mx-0 lg:px-0 scrollbar-none">
                {forums.map(forum => {
                  const active = selectedForum?.id === forum.id
                  const accent = ACCENT[hueFor(forum.id)]
                  return (
                    <button
                      key={forum.id}
                      onClick={() => {
                        setSelectedForum(forum)
                        setSelectedThread(null)
                      }}
                      className={`shrink-0 min-w-[190px] lg:min-w-0 lg:w-full text-left p-3 rounded-2xl border-l-4 transition-all ${
                        active
                          ? `bg-white shadow-sm ${accent.border} ring-1 ring-gray-100`
                          : 'bg-white/60 border-transparent hover:bg-white hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <MessageSquare className={`h-4 w-4 shrink-0 ${active ? accent.text : 'text-gray-400'}`} />
                        <p className={`text-sm font-medium truncate ${active ? 'text-gray-900' : 'text-gray-700'}`}>{forum.name}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-400 ml-6">
                        <span>{forum.threadCount} threads</span>
                        {forum.isLocked && <Lock className="h-3 w-3 text-orange-500" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="min-w-0">

            {/* No forum selected */}
            {!selectedForum && (
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-600">Select a forum</p>
                <p className="text-sm text-gray-400 mt-1">Choose a forum to view its threads</p>
              </div>
            )}

            {/* Thread detail */}
            {selectedForum && selectedThread && (
              <ThreadView
                thread={selectedThread}
                orgId={activeOrg!.id}
                currentUserId={user?.id}
                onBack={() => setSelectedThread(null)}
                onRefresh={fetchThreads}
              />
            )}

            {/* Thread list */}
            {selectedForum && !selectedThread && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search threads..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="pl-10 rounded-full border-gray-200 focus-visible:ring-teal-400"
                    />
                  </div>
                  <Button
                    size="sm"
                    className="bg-teal-600 hover:bg-teal-700 shrink-0 rounded-full"
                    onClick={() => setCreateThreadOpen(true)}
                    disabled={selectedForum.isLocked}
                  >
                    <Plus className="h-4 w-4 mr-1" /> New Thread
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full shrink-0"
                    onClick={fetchThreads}
                  >
                    <RefreshCw className={`h-4 w-4 ${threadsLoading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>

                {selectedForum.isLocked && (
                  <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-100 rounded-xl text-xs text-orange-700">
                    <Lock className="h-4 w-4 shrink-0" /> This forum is locked. No new threads can be posted.
                  </div>
                )}

                {threadsLoading ? (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
                  </div>
                ) : threads.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center">
                    <MessageCircle className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p className="font-medium text-gray-600">No threads yet</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {search ? 'Try a different search' : 'Start the conversation'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {threads.map(thread => (
                      <Card
                        key={thread.id}
                        className="cursor-pointer border-0 shadow-sm ring-1 ring-gray-100 hover:ring-teal-200 hover:shadow-md transition-all rounded-2xl group"
                        onClick={() => setSelectedThread(thread)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <UserAvatar user={thread.user} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                {thread.isPinned && <Pin className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                                <p className="font-semibold text-[15px] text-gray-900 group-hover:text-teal-700 transition-colors truncate">
                                  {thread.title}
                                </p>
                                {thread.isLocked && <Lock className="h-3.5 w-3.5 text-orange-500 shrink-0" />}
                              </div>
                              <p className="text-sm text-gray-500 line-clamp-1">{thread.content}</p>
                              <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                                <span className="font-medium text-gray-500">{thread.user.firstName || thread.user.email.split('@')[0]}</span>
                                <span>·</span>
                                <span>{timeAgo(thread.createdAt)}</span>
                                <span className="ml-auto flex items-center gap-3 sm:ml-0">
                                  <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{thread.replyCount}</span>
                                  <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{thread.viewCount}</span>
                                  <span className="flex items-center gap-1 text-teal-600"><ThumbsUp className="h-3 w-3" />{thread.upvoteCount}</span>
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Create Forum Dialog */}
        <Dialog open={createForumOpen} onOpenChange={setCreateForumOpen}>
          <DialogContent className="max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-teal-600" /> Create Forum
              </DialogTitle>
              <DialogDescription>Set up a new discussion forum for a course or topic.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Forum Name <span className="text-red-500">*</span></Label>
                <Input
                  placeholder="e.g. Module 1 Q&A"
                  value={forumName}
                  onChange={e => setForumName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Description</Label>
                <Textarea
                  placeholder="What is this forum for?"
                  value={forumDesc}
                  onChange={e => setForumDesc(e.target.value)}
                  rows={3}
                  className="resize-none text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Course ID (optional)</Label>
                <Input
                  placeholder="Link to a course"
                  value={forumCourseId}
                  onChange={e => setForumCourseId(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl border bg-gray-50/50">
                <div>
                  <p className="text-sm font-medium text-gray-800">Locked</p>
                  <p className="text-xs text-gray-500">Prevent new threads from being posted</p>
                </div>
                <Switch checked={forumLocked} onCheckedChange={setForumLocked} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => setCreateForumOpen(false)} disabled={saving}>Cancel</Button>
                <Button
                  size="sm"
                  className="bg-teal-600 hover:bg-teal-700 rounded-full"
                  onClick={handleCreateForum}
                  disabled={saving || !forumName.trim()}
                >
                  {saving ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Creating…</> : 'Create Forum'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Create Thread Dialog */}
        <Dialog open={createThreadOpen} onOpenChange={setCreateThreadOpen}>
          <DialogContent className="max-w-lg rounded-2xl">
            <DialogHeader>
              <DialogTitle>New Thread</DialogTitle>
              <DialogDescription>
                Post a new thread in <span className="font-medium">{selectedForum?.name}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Title <span className="text-red-500">*</span></Label>
                <Input
                  placeholder="What's your question or topic?"
                  value={threadTitle}
                  onChange={e => { setThreadTitle(e.target.value); if (threadErrors.title) setThreadErrors(p => ({ ...p, title: '' })) }}
                  className={threadErrors.title ? 'border-red-400' : ''}
                />
                {threadErrors.title && <p className="text-xs text-red-500">{threadErrors.title}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Content <span className="text-red-500">*</span></Label>
                <Textarea
                  placeholder="Describe your question or topic in detail..."
                  value={threadContent}
                  onChange={e => { setThreadContent(e.target.value); if (threadErrors.content) setThreadErrors(p => ({ ...p, content: '' })) }}
                  rows={5}
                  className="resize-none text-sm"
                />
                {threadErrors.content && <p className="text-xs text-red-500">{threadErrors.content}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => setCreateThreadOpen(false)} disabled={saving}>Cancel</Button>
                <Button size="sm" className="bg-teal-600 hover:bg-teal-700 rounded-full" onClick={handleCreateThread} disabled={saving}>
                  {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5 mr-1.5" />}
                  Post Thread
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}