import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateLiveSessionDto,
  UpdateLiveSessionDto,
  RegisterForSessionDto,
  UpdateAttendanceDto,
  LiveSessionFilterDto,
  SessionStatus,
  AttendanceStatus,
  Platform,
  BulkSessionUpdateDto,
} from './dto/live-session.dto';

@Injectable()
export class LiveSessionService {
  constructor(private prisma: PrismaService) { }

  async createLiveSession(data: CreateLiveSessionDto, userId: string, orgId: string) {
    // Validate course/module/lesson belongs to org
    if (data.courseId) {
      const course = await this.prisma.course.findFirst({
        where: {
          id: data.courseId,
          orgId,
        },
      });

      if (!course) {
        throw new NotFoundException('Course not found');
      }
    }

    if (data.moduleId) {
      const module = await this.prisma.courseModule.findFirst({
        where: {
          id: data.moduleId,
          course: {
            orgId,
          },
        },
      });

      if (!module) {
        throw new NotFoundException('Module not found');
      }
    }

    if (data.lessonId) {
      const lesson = await this.prisma.lesson.findFirst({
        where: {
          id: data.lessonId,
          module: {
            course: {
              orgId,
            },
          },
        },
      });

      if (!lesson) {
        throw new NotFoundException('Lesson not found');
      }
    }

    const session = await this.prisma.liveSession.create({
      data: {
        title: data.title,
        description: data.description,
        courseId: data.courseId,
        moduleId: data.moduleId,
        lessonId: data.lessonId,
        instructorId: userId,
        scheduledAt: new Date(data.scheduledAt),
        duration: data.duration,
        meetingUrl: data.meetingUrl,
        platform: data.platform,
        platformMeetingId: data.platformMeetingId,
        maxParticipants: data.maxParticipants,
        status: SessionStatus.SCHEDULED,
        requireRegistration: data.requireRegistration || false,
        // isPublic: data.isPublic || false,
        metadata: data.metadata,
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        module: {
          select: {
            id: true,
            title: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return this.enrichSessionWithStats(session, userId);
  }

  async getLiveSessions(filter: LiveSessionFilterDto, userId: string, orgId: string) {
    const where: any = {
      OR: [
        { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
        { course: { orgId } },
        { module: { course: { orgId } } },
        { lesson: { module: { course: { orgId } } } },
      ],
    };

    if (filter.courseId) {
      where.courseId = filter.courseId;
    }

    if (filter.moduleId) {
      where.moduleId = filter.moduleId;
    }

    if (filter.lessonId) {
      where.lessonId = filter.lessonId;
    }

    if (filter.instructorId) {
      where.instructorId = filter.instructorId;
    }

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.fromDate) {
      where.scheduledAt = {
        ...where.scheduledAt,
        gte: new Date(filter.fromDate),
      };
    }

    if (filter.toDate) {
      where.scheduledAt = {
        ...where.scheduledAt,
        lte: new Date(filter.toDate),
      };
    }

    if (filter.upcoming !== undefined) {
      const now = new Date();
      where.scheduledAt = filter.upcoming
        ? { gte: now }
        : { lt: now };
    }

    if (filter.past !== undefined) {
      const now = new Date();
      where.scheduledAt = filter.past
        ? { lt: now }
        : { gte: now };
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const sessions = await this.prisma.liveSession.findMany({
      where,
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        module: {
          select: {
            id: true,
            title: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: {
            attendees: true,
          },
        },
        attendees: {
          where: { userId },
          take: 1,
        },
      },
      orderBy: {
        scheduledAt: 'asc',
      },
    });

    return sessions.map(session => this.enrichSessionWithStats(session, userId));
  }

  async getLiveSession(id: string, userId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        module: {
          select: {
            id: true,
            title: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: {
            attendees: true,
          },
        },
        attendees: {
          where: { userId },
          take: 1,
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    return this.enrichSessionWithStats(session, userId);
  }

  async updateLiveSession(id: string, data: UpdateLiveSessionDto, userId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if user is the instructor or admin
    if (session.instructorId !== userId) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('Only the instructor or admin can update this session');
      }
    }

    const updatedSession = await this.prisma.liveSession.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
        duration: data.duration,
        meetingUrl: data.meetingUrl,
        platform: data.platform,
        recordingUrl: data.recordingUrl,
        maxParticipants: data.maxParticipants,
        status: data.status,
        requireRegistration: data.requireRegistration,
        // isPublic: data.isPublic,
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        module: {
          select: {
            id: true,
            title: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return this.enrichSessionWithStats(updatedSession, userId);
  }

  async deleteLiveSession(id: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    await this.prisma.liveSession.delete({
      where: { id },
    });

    return { message: 'Live session deleted successfully' };
  }

  async registerForSession(sessionId: string, userId: string, data?: RegisterForSessionDto) {
    const session = await this.prisma.liveSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if session requires registration
    if (!session.requireRegistration) {
      throw new BadRequestException('This session does not require registration');
    }

    // Check if session is still open for registration
    if (session.status !== SessionStatus.SCHEDULED) {
      throw new BadRequestException('Registration is closed for this session');
    }

    // Check max participants
    if (session.maxParticipants) {
      const attendeeCount = await this.prisma.sessionAttendee.count({
        where: { sessionId },
      });

      if (attendeeCount >= session.maxParticipants) {
        throw new BadRequestException('Session is full');
      }
    }

    // Check if user is already registered
    const existingRegistration = await this.prisma.sessionAttendee.findUnique({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
    });

    if (existingRegistration) {
      throw new BadRequestException('You are already registered for this session');
    }

    return this.prisma.sessionAttendee.create({
      data: {
        sessionId,
        userId,
        status: AttendanceStatus.REGISTERED,
      },
      include: {
        session: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
  }

  async cancelRegistration(sessionId: string, userId: string) {
    const registration = await this.prisma.sessionAttendee.findUnique({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    await this.prisma.sessionAttendee.delete({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
    });

    return { message: 'Registration cancelled successfully' };
  }

  async joinSession(sessionId: string, userId: string) {
    const session = await this.prisma.liveSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if session is live
    if (session.status !== SessionStatus.LIVE) {
      throw new BadRequestException('Session is not currently live');
    }

    // Check if user is registered (if required)
    if (session.requireRegistration) {
      const registration = await this.prisma.sessionAttendee.findUnique({
        where: {
          sessionId_userId: {
            sessionId,
            userId,
          },
        },
      });

      if (!registration) {
        throw new ForbiddenException('You must be registered to join this session');
      }
    }

    // Update or create attendee record
    const attendee = await this.prisma.sessionAttendee.upsert({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
      update: {
        joinedAt: new Date(),
        status: AttendanceStatus.ATTENDED,
      },
      create: {
        sessionId,
        userId,
        joinedAt: new Date(),
        status: AttendanceStatus.ATTENDED,
      },
      include: {
        session: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    return attendee;
  }

  async leaveSession(sessionId: string, userId: string) {
    const attendee = await this.prisma.sessionAttendee.findUnique({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
    });

    if (!attendee) {
      throw new NotFoundException('You are not attending this session');
    }

    if (!attendee.joinedAt) {
      throw new BadRequestException('You have not joined this session');
    }

    const leftAt = new Date();
    const durationMins = Math.round((leftAt.getTime() - attendee.joinedAt.getTime()) / 1000 / 60);

    return this.prisma.sessionAttendee.update({
      where: {
        sessionId_userId: {
          sessionId,
          userId,
        },
      },
      data: {
        leftAt,
        durationMins,
      },
      include: {
        session: true,
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
  }

  async getSessionAttendees(sessionId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    return this.prisma.sessionAttendee.findMany({
      where: { sessionId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        session: {
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            duration: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'desc',
      },
    });
  }

  async updateAttendeeStatus(attendeeId: string, data: UpdateAttendanceDto, orgId: string) {
    const attendee = await this.prisma.sessionAttendee.findFirst({
      where: {
        id: attendeeId,
        session: {
          OR: [
            { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
            { course: { orgId } },
            { module: { course: { orgId } } },
            { lesson: { module: { course: { orgId } } } },
          ],
        },
      },
    });

    if (!attendee) {
      throw new NotFoundException('Attendee not found');
    }

    return this.prisma.sessionAttendee.update({
      where: { id: attendeeId },
      data: {
        status: data.status,
        durationMins: data.durationMins,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        session: {
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            duration: true,
          },
        },
      },
    });
  }

  async getSessionStatistics(sessionId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
      include: {
        attendees: true,
        _count: {
          select: {
            attendees: true,
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    const totalAttendees = session._count.attendees;
    const attendedCount = session.attendees.filter(a => a.status === AttendanceStatus.ATTENDED).length;
    const registeredCount = session.attendees.filter(a => a.status === AttendanceStatus.REGISTERED).length;
    const absentCount = session.attendees.filter(a => a.status === AttendanceStatus.ABSENT).length;

    // Calculate average attendance duration
    const attendeesWithDuration = session.attendees.filter(a => a.durationMins);
    const totalDuration = attendeesWithDuration.reduce((sum, a) => sum + (a.durationMins || 0), 0);
    const averageDuration = attendeesWithDuration.length > 0
      ? totalDuration / attendeesWithDuration.length
      : 0;

    // Calculate attendance rate (if registration was required)
    let attendanceRate = 0;
    if (session.requireRegistration && registeredCount > 0) {
      attendanceRate = (attendedCount / registeredCount) * 100;
    }

    return {
      sessionId: session.id,
      title: session.title,
      totalAttendees,
      attendedCount,
      registeredCount,
      absentCount,
      averageDuration: Math.round(averageDuration * 100) / 100,
      attendanceRate: Math.round(attendanceRate * 100) / 100,
      maxParticipants: session.maxParticipants,
      utilizationRate: session.maxParticipants
        ? Math.round((totalAttendees / session.maxParticipants) * 100 * 100) / 100
        : null,
      attendees: session.attendees.map(attendee => ({
        id: attendee.id,
        userId: attendee.userId,
        status: attendee.status,
        joinedAt: attendee.joinedAt,
        leftAt: attendee.leftAt,
        durationMins: attendee.durationMins,
      })),
    };
  }

  async bulkUpdate(data: BulkSessionUpdateDto, orgId: string) {
    const updates = data.sessions.map(session =>
      this.prisma.liveSession.updateMany({
        where: {
          id: session.id,
          OR: [
            { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
            { course: { orgId } },
            { module: { course: { orgId } } },
            { lesson: { module: { course: { orgId } } } },
          ],
        },
        data: {
          ...(session.title && { title: session.title }),
          ...(session.description && { description: session.description }),
          ...(session.status && { status: session.status }),
          ...(data.cancelAll && { status: SessionStatus.CANCELLED }),
        },
      })
    );

    await Promise.all(updates);

    return { message: 'Live sessions updated successfully' };
  }

  async getUpcomingSessions(userId: string, orgId: string) {
    const now = new Date();

    return this.getLiveSessions({
      upcoming: true,
    }, userId, orgId);
  }

  async getPastSessions(userId: string, orgId: string) {
    return this.getLiveSessions({
      past: true,
    }, userId, orgId);
  }

  async getUserSessions(userId: string, orgId: string) {
    // Get sessions user is registered for or attended
    const attendeeSessions = await this.prisma.sessionAttendee.findMany({
      where: {
        userId,
        session: {
          OR: [
            { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
            { course: { orgId } },
            { module: { course: { orgId } } },
            { lesson: { module: { course: { orgId } } } },
          ],
        },
      },
      include: {
        session: {
          include: {
            instructor: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                attendees: true,
              },
            },
          },
        },
      },
      orderBy: {
        session: {
          scheduledAt: 'desc',
        },
      },
    });

    return attendeeSessions.map(attendee =>
      this.enrichSessionWithStats(attendee.session, userId)
    );
  }

  async getInstructorSessions(userId: string, orgId: string) {
    return this.getLiveSessions({
      instructorId: userId,
    }, userId, orgId);
  }

  async getPlatformStatistics(filter: LiveSessionFilterDto, orgId: string) {
    const sessions = await this.getLiveSessions(filter, "", orgId);

    const totalSessions = sessions.length;
    const upcomingSessions = sessions.filter(s =>
      s.status === SessionStatus.SCHEDULED &&
      new Date(s.scheduledAt) > new Date()
    ).length;

    const completedSessions = sessions.filter(s =>
      s.status === SessionStatus.COMPLETED
    ).length;

    const totalAttendees = sessions.reduce((sum, session) => sum + session.attendeeCount, 0);
    const averageAttendance = totalSessions > 0 ? totalAttendees / totalSessions : 0;

    const sessionsWithDuration = sessions.filter(s => s.duration);
    const totalDuration = sessionsWithDuration.reduce((sum, session) => sum + session.duration, 0);
    const averageDuration = sessionsWithDuration.length > 0 ? totalDuration / sessionsWithDuration.length : 0;

    // Get popular sessions (top 5 by attendance)
    const popularSessions = [...sessions]
      .sort((a, b) => b.attendeeCount - a.attendeeCount)
      .slice(0, 5);

    return {
      totalSessions,
      upcomingSessions,
      completedSessions,
      totalAttendees,
      averageAttendance: Math.round(averageAttendance * 100) / 100,
      averageDuration: Math.round(averageDuration * 100) / 100,
      popularSessions,
    };
  }

  async startSession(sessionId: string, userId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if user is the instructor or admin
    if (session.instructorId !== userId) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('Only the instructor or admin can start this session');
      }
    }

    // Check if session is scheduled
    if (session.status !== SessionStatus.SCHEDULED) {
      throw new BadRequestException('Session must be scheduled to start');
    }

    // Check if scheduled time is appropriate (within reasonable time before/after)
    const now = new Date();
    const scheduledTime = new Date(session.scheduledAt);
    const timeDiff = Math.abs(now.getTime() - scheduledTime.getTime()) / 1000 / 60; // in minutes

    if (timeDiff > 30) { // Allow 30 minutes before/after scheduled time
      throw new BadRequestException('Session can only be started within 30 minutes of scheduled time');
    }

    return this.prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.LIVE,
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
  }

  async endSession(sessionId: string, userId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if user is the instructor or admin
    if (session.instructorId !== userId) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('Only the instructor or admin can end this session');
      }
    }

    // Check if session is live
    if (session.status !== SessionStatus.LIVE) {
      throw new BadRequestException('Session is not currently live');
    }

    return this.prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.COMPLETED,
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
  }

  async cancelSession(sessionId: string, userId: string, orgId: string, reason?: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if user is the instructor or admin
    if (session.instructorId !== userId) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('Only the instructor or admin can cancel this session');
      }
    }

    // Check if session can be cancelled
    if (session.status === SessionStatus.COMPLETED || session.status === SessionStatus.CANCELLED) {
      throw new BadRequestException(`Session is already ${session.status.toLowerCase()}`);
    }

    const updatedSession = await this.prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        status: SessionStatus.CANCELLED,
        metadata: {
          ...(session.metadata as any),
          cancellationReason: reason,
          cancelledAt: new Date(),
          cancelledBy: userId,
        },
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    // Notify attendees about cancellation
    // This would typically involve sending emails or notifications

    return updatedSession;
  }

  async updateRecording(sessionId: string, recordingUrl: string, userId: string, orgId: string) {
    const session = await this.prisma.liveSession.findFirst({
      where: {
        id: sessionId,
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    });

    if (!session) {
      throw new NotFoundException('Live session not found');
    }

    // Check if user is the instructor or admin
    if (session.instructorId !== userId) {
      const isAdmin = await this.isUserAdmin(userId, orgId);
      if (!isAdmin) {
        throw new ForbiddenException('Only the instructor or admin can update recording');
      }
    }

    // Check if session is completed
    if (session.status !== SessionStatus.COMPLETED) {
      throw new BadRequestException('Recording can only be added to completed sessions');
    }

    return this.prisma.liveSession.update({
      where: { id: sessionId },
      data: {
        recordingUrl,
      },
      include: {
        instructor: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });
  }

  private enrichSessionWithStats(session: any, userId?: string) {
    const stats = {
      attendeeCount: session._count?.attendees || 0,
      registeredCount: 0,
      attendedCount: 0,
      isRegistered: false,
      attendanceStatus: null,
    };

    if (session.attendees && session.attendees.length > 0) {
      stats.isRegistered = true;
      stats.attendanceStatus = session.attendees[0].status;

      // Count different statuses
      const attendees = session._count?.attendees
        ? [] // We don't have full attendee data here
        : session.attendees;

      if (attendees.length > 0) {
        stats.registeredCount = attendees.filter(a => a.status === AttendanceStatus.REGISTERED).length;
        stats.attendedCount = attendees.filter(a => a.status === AttendanceStatus.ATTENDED).length;
      }
    }

    return {
      ...session,
      attendeeCount: stats.attendeeCount,
      registeredCount: stats.registeredCount,
      attendedCount: stats.attendedCount,
      isRegistered: stats.isRegistered,
      attendanceStatus: stats.attendanceStatus,
    };
  }

  private async isUserAdmin(userId: string, orgId: string | null): Promise<boolean> {
    if (!orgId) return false; // Public sessions have no admins
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId,
        orgId,
        role: {
          name: 'System Administrator',
        },
      },
    });

    return !!membership;
  }
}