import apiClient from '@/lib/api/client'

export enum VoteType {
  UPVOTE   = 'UPVOTE',
  DOWNVOTE = 'DOWNVOTE',
}

export interface DiscussionForum {
  id: string
  name: string
  description?: string
  courseId?: string
  moduleId?: string
  lessonId?: string
  isLocked: boolean
  threadCount: number
  replyCount: number
  createdAt: string
  updatedAt: string
}

export interface DiscussionThread {
  id: string
  title: string
  content: string
  forumId: string
  userId: string
  isPinned: boolean
  isLocked: boolean
  viewCount: number
  replyCount: number
  upvoteCount: number
  downvoteCount: number
  userVote?: VoteType
  createdAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
  latestReply?: {
    id: string
    content: string
    userId: string
    createdAt: string
    user: { id: string; email: string; firstName?: string; lastName?: string }
  }
}

export interface DiscussionReply {
  id: string
  content: string
  threadId: string
  userId: string
  parentId?: string
  isAccepted: boolean
  depth: number
  upvoteCount: number
  downvoteCount: number
  userVote?: VoteType
  createdAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
  children?: DiscussionReply[]
}

export interface CreateForumDto {
  name: string
  description?: string
  courseId?: string
  moduleId?: string
  lessonId?: string
  isLocked?: boolean
}

export interface CreateThreadDto {
  title: string
  content: string
  tags?: string[]
}

export interface CreateReplyDto {
  content: string
  parentId?: string
}

export interface UpdateThreadDto {
  title?: string
  content?: string
  isLocked?: boolean
  isPinned?: boolean
}

export interface UpdateReplyDto {
  content?: string
  isAccepted?: boolean
}

export interface DiscussionFilterDto {
  courseId?: string
  moduleId?: string
  lessonId?: string
  userId?: string
  pinned?: boolean
  locked?: boolean
  search?: string
}

export const discussionsService = {
  // ── Forums ───────────────────────────────────────────────────────────

  async createForum(orgId: string, dto: CreateForumDto): Promise<DiscussionForum> {
    const res = await apiClient.post(`/orgs/${orgId}/discussions/forums`, dto)
    return res.data
  },

  async listForums(orgId: string, filter: DiscussionFilterDto = {}): Promise<DiscussionForum[]> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/forums`, { params: filter })
    return res.data
  },

  async getForum(forumId: string, orgId: string): Promise<DiscussionForum> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/forums/${forumId}`)
    return res.data
  },

  // ── Threads ──────────────────────────────────────────────────────────

  async createThread(forumId: string, orgId: string, dto: CreateThreadDto): Promise<DiscussionThread> {
    const res = await apiClient.post(`/orgs/${orgId}/discussions/forums/${forumId}/threads`, dto)
    return res.data
  },

  async listThreads(orgId: string, filter: DiscussionFilterDto = {}): Promise<DiscussionThread[]> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/threads`, { params: filter })
    return res.data
  },

  async getThread(threadId: string, orgId: string): Promise<DiscussionThread> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/threads/${threadId}`)
    return res.data
  },

  async updateThread(threadId: string, orgId: string, dto: UpdateThreadDto): Promise<DiscussionThread> {
    const res = await apiClient.put(`/orgs/${orgId}/discussions/threads/${threadId}`, dto)
    return res.data
  },

  async deleteThread(threadId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/discussions/threads/${threadId}`)
  },

  // ── Replies ──────────────────────────────────────────────────────────

  async createReply(threadId: string, orgId: string, dto: CreateReplyDto): Promise<DiscussionReply> {
    const res = await apiClient.post(`/orgs/${orgId}/discussions/threads/${threadId}/replies`, dto)
    return res.data
  },

  async getThreadReplies(threadId: string, orgId: string): Promise<DiscussionReply[]> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/threads/${threadId}/replies`)
    return res.data
  },

  async updateReply(replyId: string, orgId: string, dto: UpdateReplyDto): Promise<DiscussionReply> {
    const res = await apiClient.put(`/orgs/${orgId}/discussions/replies/${replyId}`, dto)
    return res.data
  },

  async deleteReply(replyId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/discussions/replies/${replyId}`)
  },

  // ── Voting ───────────────────────────────────────────────────────────

  async voteThread(threadId: string, orgId: string, voteType: VoteType): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/discussions/threads/${threadId}/vote`, { voteType })
  },

  async removeThreadVote(threadId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/discussions/threads/${threadId}/vote`)
  },

  async voteReply(replyId: string, orgId: string, voteType: VoteType): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/discussions/replies/${replyId}/vote`, { voteType })
  },

  async removeReplyVote(replyId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/discussions/replies/${replyId}/vote`)
  },

  // ── Search + user ────────────────────────────────────────────────────

  async search(orgId: string, q: string): Promise<{ threads: DiscussionThread[]; replies: DiscussionReply[] }> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/search`, { params: { q } })
    return res.data
  },

  async getMyThreads(orgId: string): Promise<DiscussionThread[]> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/my/threads`)
    return res.data
  },

  async getMyReplies(orgId: string): Promise<DiscussionReply[]> {
    const res = await apiClient.get(`/orgs/${orgId}/discussions/my/replies`)
    return res.data
  },
}