'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  discussionsService, DiscussionForum, DiscussionThread, DiscussionReply,
  VoteType, CreateForumDto, CreateThreadDto, CreateReplyDto,
} from '@/lib/services/discussions.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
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
  AlertCircle, ChevronRight, ArrowLeft, MoreVertical,
  Trash, Edit, Pin, Lock, Unlock, ThumbsUp, ThumbsDown,
  Eye, Reply, CheckCircle, MessageCircle, TrendingUp,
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

function UserAvatar({ user, size = 'sm' }: {
  user: { firstName?: string; lastName?: string; email: string; avatar?: string }
  size?: 'sm' | 'md'
}) {
  const initials = user.firstName
    ? `${user.firstName[0]}${user.lastName?.[0] ?? ''}`
    : user.email[0].toUpperCase()
  const sz = size === 'sm' ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm'
  if (user.avatar) {
    return <img src={user.avatar} className={`${sz} rounded-full object-cover`} alt="" />
  }
  return (
    <div className={`${sz} rounded-full bg-blue-100 flex items-center justify-center shrink-0 font-semibold text-blue-700`}>
      {initials}
    </div>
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
}: {
  reply: DiscussionReply
  threadId: string
  orgId: string
  depth?: number
  currentUserId?: string
  onVote: (replyId: string, type: VoteType | null) => void
  onDelete: (replyId: string) => void
  onMarkAccepted: (replyId: string, accepted: boolean) => void
}) {
  const [showReply, setShowReply] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()
  const { org } = useAuth()

  const handleSubmitReply = async () => {
    if (!replyContent.trim() || !org?.id) return
    setSubmitting(true)
    try {
      await discussionsService.createReply(threadId, org.id, {
        content: replyContent.trim(),
        parentId: reply.id,
      })
      setReplyContent('')
      setShowReply(false)
      toast({ title: 'Reply posted' })
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const isOwn = currentUserId === reply.userId
  const maxDepth = 3

  return (
    <div className={`${depth > 0 ? 'ml-6 border-l-2 border-gray-100 pl-4' : ''}`}>
      <div className={`py-3 ${reply.isAccepted ? 'bg-green-50/50 rounded-lg px-3' : ''}`}>
        <div className="flex items-start gap-3">
          <UserAvatar user={reply.user} size="sm" />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-medium text-gray-900">
                {reply.user.firstName
                  ? `${reply.user.firstName} ${reply.user.lastName ?? ''}`
                  : reply.user.email}
              </span>
              <span className="text-xs text-gray-400">{timeAgo(reply.createdAt)}</span>
              {reply.isAccepted && (
                <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" /> Accepted
                </Badge>
              )}
            </div>

            <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{reply.content}</p>

            {/* Reply actions */}
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => onVote(reply.id, reply.userVote === VoteType.UPVOTE ? null : VoteType.UPVOTE)}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  reply.userVote === VoteType.UPVOTE ? 'text-blue-600 font-medium' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" /> {reply.upvoteCount}
              </button>
              <button
                onClick={() => onVote(reply.id, reply.userVote === VoteType.DOWNVOTE ? null : VoteType.DOWNVOTE)}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  reply.userVote === VoteType.DOWNVOTE ? 'text-red-600 font-medium' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" /> {reply.downvoteCount}
              </button>
              {depth < maxDepth && (
                <button
                  onClick={() => setShowReply(!showReply)}
                  className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
                >
                  <Reply className="h-3.5 w-3.5" /> Reply
                </button>
              )}
              {(isOwn) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="text-xs text-gray-400 hover:text-gray-600">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem
                      onClick={() => onMarkAccepted(reply.id, !reply.isAccepted)}
                      className="cursor-pointer text-xs"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-2" />
                      {reply.isAccepted ? 'Unmark' : 'Mark'} accepted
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
              <div className="mt-3 space-y-2">
                <Textarea
                  placeholder={`Reply to ${reply.user.firstName ?? reply.user.email}…`}
                  value={replyContent}
                  onChange={e => setReplyContent(e.target.value)}
                  rows={2}
                  className="resize-none text-sm"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 text-xs bg-blue-600 hover:bg-blue-700"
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
  const [replies, setReplies]       = useState<DiscussionReply[]>([])
  const [loading, setLoading]       = useState(true)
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

  const isOwn = currentUserId === thread.userId

  return (
    <div className="space-y-4">

      {/* Thread header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="shrink-0 mt-1">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h2 className="text-lg font-bold text-gray-900">{localThread.title}</h2>
            {localThread.isPinned && (
              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                <Pin className="h-3 w-3 mr-1" /> Pinned
              </Badge>
            )}
            {localThread.isLocked && (
              <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                <Lock className="h-3 w-3 mr-1" /> Locked
              </Badge>
            )}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={handlePinToggle} className="cursor-pointer text-sm">
              <Pin className="h-4 w-4 mr-2" />
              {localThread.isPinned ? 'Unpin' : 'Pin'} thread
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLockToggle} className="cursor-pointer text-sm">
              {localThread.isLocked
                ? <><Unlock className="h-4 w-4 mr-2" /> Unlock</>
                : <><Lock className="h-4 w-4 mr-2" /> Lock</>}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Thread body */}
      {/* <Card className="border-0 shadow-sm"> */}
      <Card className="border-0">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <UserAvatar user={localThread.user} size="md" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-semibold text-gray-900">
                  {localThread.user.firstName
                    ? `${localThread.user.firstName} ${localThread.user.lastName ?? ''}`
                    : localThread.user.email}
                </span>
                <span className="text-xs text-gray-400">{timeAgo(localThread.createdAt)}</span>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{localThread.content}</p>

              {/* Thread vote + stats */}
              <div className="flex items-center gap-4 mt-3">
                <button
                  onClick={() => handleVoteThread(localThread.userVote === VoteType.UPVOTE ? null : VoteType.UPVOTE)}
                  className={`flex items-center gap-1 text-xs transition-colors ${
                    localThread.userVote === VoteType.UPVOTE ? 'text-blue-600 font-semibold' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" /> {localThread.upvoteCount}
                </button>
                <button
                  onClick={() => handleVoteThread(localThread.userVote === VoteType.DOWNVOTE ? null : VoteType.DOWNVOTE)}
                  className={`flex items-center gap-1 text-xs transition-colors ${
                    localThread.userVote === VoteType.DOWNVOTE ? 'text-red-600 font-semibold' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" /> {localThread.downvoteCount}
                </button>
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Eye className="h-4 w-4" /> {localThread.viewCount} views
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <MessageCircle className="h-4 w-4" /> {replies.length} replies
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Replies */}
      <div className="space-y-1">
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
          </div>
        ) : replies.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No replies yet. Be the first to reply!</p>
          </div>
        ) : (
          replies.map(reply => (
            <ReplyItem
              key={reply.id}
              reply={reply}
              threadId={thread.id}
              orgId={orgId}
              currentUserId={currentUserId}
              onVote={handleVoteReply}
              onDelete={handleDeleteReply}
              onMarkAccepted={handleMarkAccepted}
            />
          ))
        )}
      </div>

      {/* Reply composer */}
      {!localThread.isLocked && (
        <Card className="border-0">
          <CardContent className="p-4 space-y-3">
            <Label className="text-sm font-medium">Post a Reply</Label>
            <Textarea
              placeholder="Share your thoughts…"
              value={replyContent}
              onChange={e => setReplyContent(e.target.value)}
              rows={3}
              className="resize-none text-sm"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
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
      )}

      {localThread.isLocked && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-100 rounded-lg text-xs text-orange-700">
          <Lock className="h-4 w-4 shrink-0" />
          This thread is locked. No new replies can be posted.
        </div>
      )}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function DiscussionsPage() {
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()

  // Forums
  const [forums, setForums]             = useState<DiscussionForum[]>([])
  const [selectedForum, setSelectedForum] = useState<DiscussionForum | null>(null)

  // Threads
  const [threads, setThreads]           = useState<DiscussionThread[]>([])
  const [selectedThread, setSelectedThread] = useState<DiscussionThread | null>(null)

  // UI state
  const [loading, setLoading]           = useState(true)
  const [threadsLoading, setThreadsLoading] = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const [search, setSearch]             = useState('')
  const [retryCount, setRetryCount]     = useState(0)

  // Dialogs
  const [createForumOpen, setCreateForumOpen] = useState(false)
  const [createThreadOpen, setCreateThreadOpen] = useState(false)
  const [saving, setSaving]             = useState(false)

  // Forum form
  const [forumName, setForumName]       = useState('')
  const [forumDesc, setForumDesc]       = useState('')
  const [forumCourseId, setForumCourseId] = useState('')
  const [forumLocked, setForumLocked]   = useState(false)

  // Thread form
  const [threadTitle, setThreadTitle]   = useState('')
  const [threadContent, setThreadContent] = useState('')
  const [threadErrors, setThreadErrors] = useState<Record<string, string>>({})

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchForums = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      const data = await discussionsService.listForums(activeOrg.id)
      setForums(Array.isArray(data) ? data : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load forums')
    } finally {
      setLoading(false)
    }
  }

  const fetchThreads = async (forumId?: string) => {
    if (!activeOrg?.id) return
    setThreadsLoading(true)
    try {
      const data = await discussionsService.listThreads(activeOrg.id, {
        search: search || undefined,
      })
      // filter by forum if one is selected
      const list = Array.isArray(data) ? data : []
      setThreads(forumId ? list.filter((t: DiscussionThread) => t.forumId === forumId) : list)
    } catch (err: any) {
      console.error('Failed to load threads:', err)
    } finally {
      setThreadsLoading(false)
    }
  }

  useEffect(() => { fetchForums() }, [activeOrg?.id, retryCount])
  useEffect(() => {
    if (selectedForum) fetchThreads(selectedForum.id)
  }, [selectedForum, search])

  // ── Handlers ───────────────────────────────────────────────────────────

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
      fetchThreads(selectedForum.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteThread = async (threadId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this thread and all replies?')) return
    try {
      await discussionsService.deleteThread(threadId, activeOrg.id)
      toast({ title: 'Thread deleted' })
      if (selectedForum) fetchThreads(selectedForum.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.message, variant: 'destructive' })
    }
  }

  // ── Loading / Error ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
          <div className="lg:col-span-3">
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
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
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dis<span className="text-blue-600">K</span>ussions</h1>
          <p className="text-sm text-gray-500 mt-1">Forums and community threads</p>
        </div>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => setCreateForumOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> New Forum
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* ── Forum Sidebar ────────────────────────────────────────────── */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">Forums</p>

          {forums.length === 0 ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center">
              <MessageSquare className="h-8 w-8 text-gray-300 mx-auto mb-2" />
              <p className="text-xs text-gray-500">No forums yet</p>
              <Button size="sm" variant="ghost" className="mt-2 text-xs" onClick={() => setCreateForumOpen(true)}>
                Create one
              </Button>
            </div>
          ) : (
            forums.map(forum => (
              <button
                key={forum.id}
                onClick={() => {
                  setSelectedForum(forum)
                  setSelectedThread(null)
                }}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  selectedForum?.id === forum.id
                    ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-300'
                    : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <MessageSquare className={`h-4 w-4 shrink-0 ${selectedForum?.id === forum.id ? 'text-blue-600' : 'text-gray-400'}`} />
                  <p className="text-sm font-medium text-gray-900 truncate">{forum.name}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 ml-6">
                  <span>{forum.threadCount} threads</span>
                  {forum.isLocked && <Lock className="h-3 w-3 text-orange-500" />}
                </div>
              </button>
            ))
          )}
        </div>

        {/* ── Main Content ─────────────────────────────────────────────── */}
        <div className="lg:col-span-3">

          {/* No forum selected */}
          {!selectedForum && (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
              <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600">Select a forum</p>
              <p className="text-sm text-gray-400 mt-1">Choose a forum from the left to view its threads</p>
            </div>
          )}

          {/* Thread detail */}
          {selectedForum && selectedThread && (
            <ThreadView
              thread={selectedThread}
              orgId={activeOrg!.id}
              currentUserId={user?.id}
              onBack={() => setSelectedThread(null)}
              onRefresh={() => fetchThreads(selectedForum.id)}
            />
          )}

          {/* Thread list */}
          {selectedForum && !selectedThread && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search threads..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 shrink-0"
                  onClick={() => setCreateThreadOpen(true)}
                  disabled={selectedForum.isLocked}
                >
                  <Plus className="h-4 w-4 mr-1" /> New Thread
                </Button>
                <Button variant="outline" size="sm" onClick={() => fetchThreads(selectedForum.id)}>
                  <RefreshCw className={`h-4 w-4 ${threadsLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>

              {selectedForum.isLocked && (
                <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-100 rounded-lg text-xs text-orange-700">
                  <Lock className="h-4 w-4 shrink-0" /> This forum is locked. No new threads can be posted.
                </div>
              )}

              {threadsLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
                </div>
              ) : threads.length === 0 ? (
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
                  <MessageCircle className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                  <p className="font-medium text-gray-600">No threads yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    {search ? 'Try a different search' : 'Start the conversation'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {threads.map(thread => (
                    <Card
                      key={thread.id}
                      // className="border shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
                      className="border cursor-pointer group"
                      onClick={() => setSelectedThread(thread)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <UserAvatar user={thread.user} />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              {thread.isPinned && (
                                <Pin className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                              )}
                              <p className="font-semibold text-sm text-gray-900 group-hover:text-blue-700 transition-colors truncate">
                                {thread.title}
                              </p>
                              {thread.isLocked && (
                                <Lock className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-1">{thread.content}</p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400 flex-wrap">
                              <span>
                                {thread.user.firstName
                                  ? `${thread.user.firstName} ${thread.user.lastName ?? ''}`
                                  : thread.user.email}
                              </span>
                              <span>{timeAgo(thread.createdAt)}</span>
                              <span className="flex items-center gap-1">
                                <MessageCircle className="h-3 w-3" />{thread.replyCount}
                              </span>
                              <span className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />{thread.viewCount}
                              </span>
                              <span className="flex items-center gap-1">
                                <ThumbsUp className="h-3 w-3" />{thread.upvoteCount}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={e => { e.stopPropagation(); handleDeleteThread(thread.id) }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-500 shrink-0"
                          >
                            <Trash className="h-4 w-4" />
                          </button>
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

      {/* ── Create Forum Dialog ────────────────────────────────────────── */}
      <Dialog open={createForumOpen} onOpenChange={setCreateForumOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Forum</DialogTitle>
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
            <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
              <div>
                <p className="text-sm font-medium text-gray-800">Locked</p>
                <p className="text-xs text-gray-500">Prevent new threads from being posted</p>
              </div>
              <Switch checked={forumLocked} onCheckedChange={setForumLocked} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCreateForumOpen(false)} disabled={saving}>Cancel</Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleCreateForum}
                disabled={saving || !forumName.trim()}
              >
                {saving ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Creating…</> : 'Create Forum'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Create Thread Dialog ───────────────────────────────────────── */}
      <Dialog open={createThreadOpen} onOpenChange={setCreateThreadOpen}>
        <DialogContent className="max-w-lg">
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
                className={`resize-none text-sm ${threadErrors.content ? 'border-red-400' : ''}`}
                rows={5}
              />
              {threadErrors.content && <p className="text-xs text-red-500">{threadErrors.content}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCreateThreadOpen(false)} disabled={saving}>Cancel</Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleCreateThread}
                disabled={saving}
              >
                {saving
                  ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Posting…</>
                  : <><MessageSquare className="h-3.5 w-3.5 mr-1.5" /> Post Thread</>}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}