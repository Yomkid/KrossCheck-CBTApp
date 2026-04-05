import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateDiscussionForumDto,
  CreateDiscussionThreadDto,
  CreateDiscussionReplyDto,
  UpdateDiscussionThreadDto,
  UpdateDiscussionReplyDto,
  DiscussionFilterDto,
  VoteType,
} from './dto/discussion.dto';

@Injectable()
export class DiscussionService {
  constructor(private prisma: PrismaService) { }

  async createForum(data: CreateDiscussionForumDto, orgId: string) {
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

    return this.prisma.discussionForum.create({
      data: {
        name: data.name,
        description: data.description,
        courseId: data.courseId,
        moduleId: data.moduleId,
        lessonId: data.lessonId,
        isLocked: data.isLocked || false,
      },
    });
  }

  async getForums(filter: DiscussionFilterDto, userId: string, orgId: string) {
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

    const forums = await this.prisma.discussionForum.findMany({
      where,
      include: {
        // Get thread count separately
        threads: {
          select: { id: true },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Enrich forums with counts and latest thread
    const enrichedForums = await Promise.all(
      forums.map(async (forum) => {
        // Get thread count
        const threadCount = await this.prisma.discussionThread.count({
          where: { forumId: forum.id },
        });

        // Get latest thread
        const latestThread = await this.prisma.discussionThread.findFirst({
          where: { forumId: forum.id },
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        });

        // Get total replies in forum
        const replyCount = await this.prisma.discussionReply.count({
          where: {
            thread: {
              forumId: forum.id,
            },
          },
        });

        return {
          ...forum,
          threadCount,
          replyCount,
          latestThread,
        };
      })
    );

    return enrichedForums;
  }

  async getForum(id: string, userId: string) {
    const forum = await this.prisma.discussionForum.findUnique({
      where: { id },
      include: {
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

    if (!forum) {
      throw new NotFoundException('Forum not found');
    }

    // Check if forum is locked
    if (forum.isLocked) {
      // Check if user is instructor or admin
      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('This forum is locked');
      }
    }

    // Get thread count
    const threadCount = await this.prisma.discussionThread.count({
      where: { forumId: id },
    });

    return {
      ...forum,
      threadCount,
    };
  }

  async createThread(forumId: string, userId: string, data: CreateDiscussionThreadDto) {
    const forum = await this.prisma.discussionForum.findUnique({
      where: { id: forumId },
    });

    if (!forum) {
      throw new NotFoundException('Forum not found');
    }

    if (forum.isLocked) {
      // Check if user is instructor or admin
      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('Cannot create thread in locked forum');
      }
    }

    const thread = await this.prisma.discussionThread.create({
      data: {
        forumId,
        userId,
        title: data.title,
        content: data.content,
        // Remove tags: data.tags || [], since it doesn't exist in schema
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
        forum: true,
      },
    });

    return thread;
  }

  async getThreads(filter: DiscussionFilterDto, userId: string, orgId: string) {
    const where: any = {
      forum: {
        OR: [
          { courseId: null, moduleId: null, lessonId: null }, // ← Add this line
          { course: { orgId } },
          { module: { course: { orgId } } },
          { lesson: { module: { course: { orgId } } } },
        ],
      },
    };

    if (filter.courseId) {
      where.forum.courseId = filter.courseId;
    }

    if (filter.moduleId) {
      where.forum.moduleId = filter.moduleId;
    }

    if (filter.lessonId) {
      where.forum.lessonId = filter.lessonId;
    }

    if (filter.userId) {
      where.userId = filter.userId;
    }

    if (filter.pinned !== undefined) {
      where.isPinned = filter.pinned;
    }

    if (filter.locked !== undefined) {
      where.isLocked = filter.locked;
    }

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { content: { contains: filter.search, mode: 'insensitive' } },
        // Remove tags search since it doesn't exist
      ];
    }

    const threads = await this.prisma.discussionThread.findMany({
      where,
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
        forum: true,
        votes: {
          where: { userId },
          select: {
            voteType: true,
          },
        },
        replies: {
          take: 1,
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    // Enrich threads with counts
    const enrichedThreads = await Promise.all(
      threads.map(async (thread) => {
        const [replyCount, upvoteCount, downvoteCount] = await Promise.all([
          this.prisma.discussionReply.count({
            where: { threadId: thread.id },
          }),
          this.prisma.discussionVote.count({
            where: {
              threadId: thread.id,
              voteType: VoteType.UPVOTE,
            },
          }),
          this.prisma.discussionVote.count({
            where: {
              threadId: thread.id,
              voteType: VoteType.DOWNVOTE,
            },
          }),
        ]);

        return {
          ...thread,
          replyCount,
          upvoteCount,
          downvoteCount,
          userVote: thread.votes[0]?.voteType,
          latestReply: thread.replies[0] || null,
        };
      })
    );

    return enrichedThreads;
  }

  async getThread(id: string, userId: string) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id },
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
        forum: true,
        votes: {
          where: { userId },
          select: {
            voteType: true,
          },
        },
      },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    // Increment view count
    await this.prisma.discussionThread.update({
      where: { id },
      data: {
        viewCount: thread.viewCount + 1,
      },
    });

    // Get counts separately
    const [replyCount, upvoteCount, downvoteCount] = await Promise.all([
      this.prisma.discussionReply.count({
        where: { threadId: id },
      }),
      this.prisma.discussionVote.count({
        where: {
          threadId: id,
          voteType: VoteType.UPVOTE,
        },
      }),
      this.prisma.discussionVote.count({
        where: {
          threadId: id,
          voteType: VoteType.DOWNVOTE,
        },
      }),
    ]);

    return {
      ...thread,
      replyCount,
      upvoteCount,
      downvoteCount,
      userVote: thread.votes[0]?.voteType,
    };
  }

  async updateThread(id: string, userId: string, data: UpdateDiscussionThreadDto) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    // Check ownership or admin/instructor permissions
    if (thread.userId !== userId) {
      const forum = await this.prisma.discussionForum.findUnique({
        where: { id: thread.forumId },
        include: {
          course: true,
          module: { include: { course: true } },
          lesson: { include: { module: { include: { course: true } } } },
        },
      });

      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('You can only edit your own threads');
      }
    }

    return this.prisma.discussionThread.update({
      where: { id },
      data: {
        title: data.title,
        content: data.content,
        isLocked: data.isLocked,
        isPinned: data.isPinned,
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
      },
    });
  }

  async deleteThread(id: string, userId: string) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    // Check ownership or admin/instructor permissions
    if (thread.userId !== userId) {
      const forum = await this.prisma.discussionForum.findUnique({
        where: { id: thread.forumId },
        include: {
          course: true,
          module: { include: { course: true } },
          lesson: { include: { module: { include: { course: true } } } },
        },
      });

      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('You can only delete your own threads');
      }
    }

    await this.prisma.discussionThread.delete({
      where: { id },
    });

    return { message: 'Thread deleted successfully' };
  }

  async createReply(threadId: string, userId: string, data: CreateDiscussionReplyDto) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    if (thread.isLocked) {
      // Check if user is instructor or admin
      const forum = await this.prisma.discussionForum.findUnique({
        where: { id: thread.forumId },
      });
      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('Cannot reply to locked thread');
      }
    }

    // Check parent reply if provided
    if (data.parentId) {
      const parentReply = await this.prisma.discussionReply.findUnique({
        where: { id: data.parentId },
      });

      if (!parentReply || parentReply.threadId !== threadId) {
        throw new NotFoundException('Parent reply not found');
      }
    }

    const reply = await this.prisma.discussionReply.create({
      data: {
        threadId,
        userId,
        content: data.content,
        parentId: data.parentId,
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
        thread: true,
      },
    });

    return reply;
  }

  async getThreadReplies(threadId: string, userId: string) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    const replies = await this.prisma.discussionReply.findMany({
      where: { threadId },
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
        votes: {
          where: { userId },
          select: {
            voteType: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Organize replies into hierarchical structure
    const replyMap = new Map();
    const rootReplies: any[] = [];

    // First pass: create map and calculate depth
    replies.forEach(reply => {
      replyMap.set(reply.id, {
        ...reply,
        depth: 0,
        children: [],
        upvoteCount: 0,
        downvoteCount: 0,
        userVote: reply.votes[0]?.voteType,
      });
    });

    // Second pass: build hierarchy and get vote counts
    await Promise.all(
      replies.map(async (reply) => {
        const replyWithDepth = replyMap.get(reply.id);

        // Get vote counts for this reply
        const [upvoteCount, downvoteCount] = await Promise.all([
          this.prisma.discussionVote.count({
            where: {
              replyId: reply.id,
              voteType: VoteType.UPVOTE,
            },
          }),
          this.prisma.discussionVote.count({
            where: {
              replyId: reply.id,
              voteType: VoteType.DOWNVOTE,
            },
          }),
        ]);

        replyWithDepth.upvoteCount = upvoteCount;
        replyWithDepth.downvoteCount = downvoteCount;

        if (reply.parentId) {
          const parent = replyMap.get(reply.parentId);
          if (parent) {
            replyWithDepth.depth = parent.depth + 1;
            parent.children.push(replyWithDepth);
          }
        } else {
          rootReplies.push(replyWithDepth);
        }
      })
    );

    return rootReplies;
  }

  async updateReply(id: string, userId: string, data: UpdateDiscussionReplyDto) {
    const reply = await this.prisma.discussionReply.findUnique({
      where: { id },
      include: {
        thread: true,
      },
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    // Check ownership or admin/instructor permissions
    if (reply.userId !== userId) {
      const forum = await this.prisma.discussionForum.findUnique({
        where: { id: reply.thread.forumId },
      });
      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('You can only edit your own replies');
      }
    }

    return this.prisma.discussionReply.update({
      where: { id },
      data: {
        content: data.content,
        isAccepted: data.isAccepted,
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
      },
    });
  }

  async deleteReply(id: string, userId: string) {
    const reply = await this.prisma.discussionReply.findUnique({
      where: { id },
      include: {
        thread: true,
      },
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    // Check ownership or admin/instructor permissions
    if (reply.userId !== userId) {
      const forum = await this.prisma.discussionForum.findUnique({
        where: { id: reply.thread.forumId },
      });
      const isInstructor = await this.checkUserPermissions(userId, forum);
      if (!isInstructor) {
        throw new ForbiddenException('You can only delete your own replies');
      }
    }

    // If reply has children, we might want to handle them differently
    const childCount = await this.prisma.discussionReply.count({
      where: { parentId: id },
    });

    if (childCount > 0) {
      // Option 1: Delete with children (cascade)
      // Option 2: Set content to "[deleted]" but keep structure
      // For now, we'll delete with cascade (Prisma handles this with onDelete: Cascade)
    }

    await this.prisma.discussionReply.delete({
      where: { id },
    });

    return { message: 'Reply deleted successfully' };
  }

  async voteThread(threadId: string, userId: string, voteType: VoteType) {
    const thread = await this.prisma.discussionThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) {
      throw new NotFoundException('Thread not found');
    }

    // Check if user already voted
    const existingVote = await this.prisma.discussionVote.findUnique({
      where: {
        userId_threadId: {
          userId,
          threadId,
        },
      },
    });

    if (existingVote) {
      // Update existing vote
      return this.prisma.discussionVote.update({
        where: {
          userId_threadId: {
            userId,
            threadId,
          },
        },
        data: {
          voteType,
        },
      });
    } else {
      // Create new vote
      return this.prisma.discussionVote.create({
        data: {
          threadId,
          userId,
          voteType,
        },
      });
    }
  }

  async voteReply(replyId: string, userId: string, voteType: VoteType) {
    const reply = await this.prisma.discussionReply.findUnique({
      where: { id: replyId },
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    // Check if user already voted
    const existingVote = await this.prisma.discussionVote.findUnique({
      where: {
        userId_replyId: {
          userId,
          replyId,
        },
      },
    });

    if (existingVote) {
      // Update existing vote
      return this.prisma.discussionVote.update({
        where: {
          userId_replyId: {
            userId,
            replyId,
          },
        },
        data: {
          voteType,
        },
      });
    } else {
      // Create new vote
      return this.prisma.discussionVote.create({
        data: {
          replyId,
          userId,
          voteType,
        },
      });
    }
  }

  async removeThreadVote(threadId: string, userId: string) {
    const vote = await this.prisma.discussionVote.findUnique({
      where: {
        userId_threadId: {
          userId,
          threadId,
        },
      },
    });

    if (!vote) {
      throw new NotFoundException('Vote not found');
    }

    await this.prisma.discussionVote.delete({
      where: {
        userId_threadId: {
          userId,
          threadId,
        },
      },
    });

    return { message: 'Vote removed successfully' };
  }

  async removeReplyVote(replyId: string, userId: string) {
    const vote = await this.prisma.discussionVote.findUnique({
      where: {
        userId_replyId: {
          userId,
          replyId,
        },
      },
    });

    if (!vote) {
      throw new NotFoundException('Vote not found');
    }

    await this.prisma.discussionVote.delete({
      where: {
        userId_replyId: {
          userId,
          replyId,
        },
      },
    });

    return { message: 'Vote removed successfully' };
  }

  async searchDiscussions(query: string, userId: string, orgId: string) {
    const threads = await this.prisma.discussionThread.findMany({
      where: {
        AND: [
          {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { content: { contains: query, mode: 'insensitive' } },
              // Remove tags search since it doesn't exist
            ],
          },
          {
            forum: {
              OR: [
                { course: { orgId } },
                { module: { course: { orgId } } },
                { lesson: { module: { course: { orgId } } } },
              ],
            },
          },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        forum: true,
      },
      take: 20,
    });

    const replies = await this.prisma.discussionReply.findMany({
      where: {
        content: { contains: query, mode: 'insensitive' },
        thread: {
          forum: {
            OR: [
              { course: { orgId } },
              { module: { course: { orgId } } },
              { lesson: { module: { course: { orgId } } } },
            ],
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        thread: {
          include: {
            forum: true,
          },
        },
      },
      take: 20,
    });

    // Get reply counts for threads
    const threadsWithCounts = await Promise.all(
      threads.map(async (thread) => {
        const replyCount = await this.prisma.discussionReply.count({
          where: { threadId: thread.id },
        });
        return {
          ...thread,
          replyCount,
        };
      })
    );

    return {
      threads: threadsWithCounts,
      replies,
    };
  }

  async getUserThreads(userId: string) {
    const threads = await this.prisma.discussionThread.findMany({
      where: { userId },
      include: {
        forum: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Get counts for each thread
    const threadsWithCounts = await Promise.all(
      threads.map(async (thread) => {
        const [replyCount, voteCount] = await Promise.all([
          this.prisma.discussionReply.count({
            where: { threadId: thread.id },
          }),
          this.prisma.discussionVote.count({
            where: { threadId: thread.id },
          }),
        ]);

        return {
          ...thread,
          replyCount,
          voteCount,
        };
      })
    );

    return threadsWithCounts;
  }

  async getUserReplies(userId: string) {
    return this.prisma.discussionReply.findMany({
      where: { userId },
      include: {
        thread: {
          include: {
            forum: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  private async checkUserPermissions(userId: string, forum: any): Promise<boolean> {
    if (!forum) return false;

    let orgId: string | null = null;

    if (forum.course) {
      orgId = forum.course.orgId;
    } else if (forum.module?.course) {
      orgId = forum.module.course.orgId;
    } else if (forum.lesson?.module?.course) {
      orgId = forum.lesson.module.course.orgId;
    }

    if (!orgId) return false;

    // Check if user is admin
    const adminMembership = await this.prisma.membership.findFirst({
      where: {
        userId,
        orgId,
        role: {
          name: 'ADMIN',
        },
      },
    });

    if (adminMembership) return true;

    // Check if user is instructor for the course
    if (forum.courseId) {
      const instructor = await this.prisma.courseInstructor.findFirst({
        where: {
          courseId: forum.courseId,
          userId,
        },
      });

      if (instructor) return true;
    }

    return false;
  }
}