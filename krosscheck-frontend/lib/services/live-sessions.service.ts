import apiClient from '@/lib/api/client'

export enum SessionStatus {
  SCHEDULED = 'SCHEDULED',
  LIVE      = 'LIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum Platform {
  ZOOM             = 'ZOOM',
  GOOGLE_MEET      = 'GOOGLE_MEET',
  MICROSOFT_TEAMS  = 'MICROSOFT_TEAMS',
  CUSTOM           = 'CUSTOM',
}

export enum AttendanceStatus {
  REGISTERED = 'REGISTERED',
  ATTENDED   = 'ATTENDED',
  ABSENT     = 'ABSENT',
  CANCELLED  = 'CANCELLED',
}

export interface LiveSession {
  id: string
  title: string
  description?: string
  courseId?: string
  moduleId?: string
  lessonId?: string
  instructorId: string
  scheduledAt: string
  duration: number
  meetingUrl?: string
  recordingUrl?: string
  maxParticipants?: number
  status: SessionStatus
  platform?: Platform
  platformMeetingId?: string
  requireRegistration: boolean
  isPublic: boolean
  createdAt: string
  updatedAt: string
  instructor: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
  course?: { id: string; title: string }
  module?: { id: string; title: string }
  lesson?: { id: string; title: string }
  attendeeCount: number
  registeredCount: number
  attendedCount: number
  isRegistered: boolean
  attendanceStatus?: AttendanceStatus
}

export interface SessionAttendee {
  id: string
  sessionId: string
  userId: string
  joinedAt?: string
  leftAt?: string
  durationMins?: number
  status: AttendanceStatus
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
  session: {
    id: string
    title: string
    scheduledAt: string
    duration: number
  }
}

export interface LiveSessionStatistics {
  totalSessions: number
  upcomingSessions: number
  completedSessions: number
  totalAttendees: number
  averageAttendance: number
  averageDuration: number
  popularSessions: LiveSession[]
}

export interface CreateLiveSessionDto {
  title: string
  description?: string
  courseId?: string
  moduleId?: string
  lessonId?: string
  scheduledAt: string
  duration: number
  meetingUrl?: string
  platform?: Platform
  platformMeetingId?: string
  maxParticipants?: number
  requireRegistration?: boolean
  isPublic?: boolean
  tags?: string[]
  metadata?: Record<string, any>
}

export interface UpdateLiveSessionDto {
  id: string
  title?: string
  description?: string
  scheduledAt?: string
  duration?: number
  meetingUrl?: string
  platform?: Platform
  recordingUrl?: string
  maxParticipants?: number
  status?: SessionStatus
  requireRegistration?: boolean
  isPublic?: boolean
}

export interface LiveSessionFilterDto {
  courseId?: string
  moduleId?: string
  lessonId?: string
  instructorId?: string
  status?: SessionStatus
  fromDate?: string
  toDate?: string
  upcoming?: boolean
  past?: boolean
  search?: string
}

export interface RegisterForSessionDto {
  email?: string
  name?: string
  note?: string
}

export interface UpdateAttendanceDto {
  status: AttendanceStatus
  durationMins?: number
  notes?: string
}

export const liveSessionsService = {
  // List sessions
  async list(orgId: string, filter: LiveSessionFilterDto = {}): Promise<LiveSession[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions`, { params: filter })
    return res.data
  },

  // Get one session
  async getOne(sessionId: string, orgId: string): Promise<LiveSession> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/${sessionId}`)
    return res.data
  },

  // Create session
  async create(orgId: string, dto: CreateLiveSessionDto): Promise<LiveSession> {
    const res = await apiClient.post(`/orgs/${orgId}/live-sessions`, dto)
    return res.data
  },

  // Update session
  async update(sessionId: string, orgId: string, dto: UpdateLiveSessionDto): Promise<LiveSession> {
    const res = await apiClient.put(`/orgs/${orgId}/live-sessions/${sessionId}`, dto)
    return res.data
  },

  // Delete session
  async remove(sessionId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/live-sessions/${sessionId}`)
  },

  // Register for session (student)
  async register(sessionId: string, orgId: string, dto: RegisterForSessionDto = {}): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/register`, dto)
  },

  // Cancel registration
  async cancelRegistration(sessionId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/live-sessions/${sessionId}/register`)
  },

  // Join session
  async join(sessionId: string, orgId: string): Promise<{ joinUrl?: string }> {
    const res = await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/join`)
    return res.data
  },

  // Leave session
  async leave(sessionId: string, orgId: string): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/leave`)
  },

  // Get attendees (instructor)
  async getAttendees(sessionId: string, orgId: string): Promise<SessionAttendee[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/${sessionId}/attendees`)
    return res.data
  },

  // Update attendee status
  async updateAttendance(attendeeId: string, orgId: string, dto: UpdateAttendanceDto): Promise<SessionAttendee> {
    const res = await apiClient.put(`/orgs/${orgId}/live-sessions/attendees/${attendeeId}`, dto)
    return res.data
  },

  // Start session (instructor)
  async start(sessionId: string, orgId: string): Promise<LiveSession> {
    const res = await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/start`)
    return res.data
  },

  // End session (instructor)
  async end(sessionId: string, orgId: string): Promise<LiveSession> {
    const res = await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/end`)
    return res.data
  },

  // Cancel session
  async cancel(sessionId: string, orgId: string, reason?: string): Promise<LiveSession> {
    const res = await apiClient.post(`/orgs/${orgId}/live-sessions/${sessionId}/cancel`, { reason })
    return res.data
  },

  // Update recording URL
  async updateRecording(sessionId: string, orgId: string, recordingUrl: string): Promise<LiveSession> {
    const res = await apiClient.put(`/orgs/${orgId}/live-sessions/${sessionId}/recording`, { recordingUrl })
    return res.data
  },

  // Get statistics
  async getStatistics(sessionId: string, orgId: string): Promise<any> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/${sessionId}/statistics`)
    return res.data
  },

  // Get upcoming sessions
  async getUpcoming(orgId: string): Promise<LiveSession[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/upcoming`)
    return res.data
  },

  // Get past sessions
  async getPast(orgId: string): Promise<LiveSession[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/past`)
    return res.data
  },

  // Get my sessions (student)
  async getMySessions(orgId: string): Promise<LiveSession[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/my/sessions`)
    return res.data
  },

  // Get instructor sessions
  async getInstructorSessions(orgId: string): Promise<LiveSession[]> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/instructor/my-sessions`)
    return res.data
  },

  // Platform statistics
  async getPlatformStats(orgId: string, filter: LiveSessionFilterDto = {}): Promise<LiveSessionStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/live-sessions/platform/statistics`, { params: filter })
    return res.data
  },
}