import apiClient from '@/lib/api/client'

export enum VoteType {
  UPVOTE = 'UPVOTE',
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


  // ============= PUBLIC/GLOBAL METHODS =============

  // Get public forums (no org required)
  async listPublicForums(params?: { type?: string; category?: string }): Promise<DiscussionForum[]> {
    const res = await apiClient.get('/discussions/forums', { params })
    return res.data
  },

  // Get a public forum
  async getPublicForum(forumId: string): Promise<DiscussionForum> {
    const res = await apiClient.get(`/discussions/forums/${forumId}`)
    return res.data
  },

  // Get threads in a public forum
  async getPublicThreads(forumId: string, filter?: any): Promise<DiscussionThread[]> {
    const res = await apiClient.get(`/discussions/forums/${forumId}/threads`, { params: filter })
    return res.data
  },

  // Create thread in public forum
  async createPublicThread(forumId: string, dto: CreateThreadDto): Promise<DiscussionThread> {
    const res = await apiClient.post(`/discussions/forums/${forumId}/threads`, dto)
    return res.data
  },

  // Get public thread
  async getPublicThread(threadId: string): Promise<DiscussionThread> {
    const res = await apiClient.get(`/discussions/threads/${threadId}`)
    return res.data
  },

  // Create reply in public thread
  async createPublicReply(threadId: string, dto: CreateReplyDto): Promise<DiscussionReply> {
    const res = await apiClient.post(`/discussions/threads/${threadId}/replies`, dto)
    return res.data
  },

  // ============= SAFE METHODS (Auto-detect route) =============

  // Safe method to get forums (auto-detects org vs public)
  async safeGetForums(orgId?: string): Promise<DiscussionForum[]> {
    try {
      if (orgId) {
        try {
          return await this.listForums(orgId)
        } catch (error: any) {
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.listPublicForums()
          }
          throw error
        }
      }
      return await this.listPublicForums()
    } catch (error) {
      console.error('Error fetching forums:', error)
      return []
    }
  },

  // Safe method to get threads
  async safeGetThreads(forumId: string, orgId?: string, filter?: any): Promise<DiscussionThread[]> {
    try {
      if (orgId) {
        try {
          const threads = await this.listThreads(orgId, { ...filter, forumId })
          return threads.filter(t => t.forumId === forumId)
        } catch (error: any) {
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.getPublicThreads(forumId, filter)
          }
          throw error
        }
      }
      return await this.getPublicThreads(forumId, filter)
    } catch (error) {
      console.error('Error fetching threads:', error)
      return []
    }
  },

  // Safe method to create a thread
  async safeCreateThread(forumId: string, dto: CreateThreadDto, orgId?: string): Promise<DiscussionThread> {
    if (orgId) {
      try {
        return await this.createThread(forumId, orgId, dto)
      } catch (error: any) {
        if (error.response?.status === 404 || error.response?.status === 403) {
          return await this.createPublicThread(forumId, dto)
        }
        throw error
      }
    }
    return await this.createPublicThread(forumId, dto)
  },

  // Safe method to create a reply
  async safeCreateReply(threadId: string, dto: CreateReplyDto, orgId?: string): Promise<DiscussionReply> {
    if (orgId) {
      try {
        return await this.createReply(threadId, orgId, dto)
      } catch (error: any) {
        if (error.response?.status === 404 || error.response?.status === 403) {
          return await this.createPublicReply(threadId, dto)
        }
        throw error
      }
    }
    return await this.createPublicReply(threadId, dto)
  },

  // Safe method to get a thread
  async safeGetThread(threadId: string, orgId?: string): Promise<DiscussionThread | null> {
    try {
      if (orgId) {
        try {
          return await this.getThread(threadId, orgId)
        } catch (error: any) {
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.getPublicThread(threadId)
          }
          throw error
        }
      }
      return await this.getPublicThread(threadId)
    } catch (error) {
      console.error('Error fetching thread:', error)
      return null
    }
  },
}