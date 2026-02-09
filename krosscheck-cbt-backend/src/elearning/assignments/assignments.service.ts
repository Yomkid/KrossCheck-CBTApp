import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateAssignmentDto,
  UpdateAssignmentDto,
  SubmitAssignmentDto,
  GradeAssignmentDto,
  AssignmentFilterDto,
//   AssignmentStatus,
//   SubmissionStatus,
} from './dto/assignment.dto';

@Injectable()
export class AssignmentService {
  constructor(private prisma: PrismaService) {}

  async createAssignment(data: CreateAssignmentDto, userId: string, orgId: string) {
    // Validate module exists and belongs to org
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

    // Only include fields that exist in your Prisma schema
    const assignmentData: any = {
      title: data.title,
      description: data.description,
      moduleId: data.moduleId,
    };

    // Add optional fields only if they exist in DTO AND are valid for Prisma
    if (data.totalMarks !== undefined) {
      assignmentData.totalMarks = data.totalMarks;
    }

    if (data.dueDate) {
      assignmentData.dueDate = new Date(data.dueDate);
    }

    // Note: Your Prisma schema doesn't have these fields:
    // - instructions, availableFrom, availableUntil, status, allowLateSubmission, 
    // - latePenalty, allowResubmission, maxAttempts, allowedFileTypes, maxFileSize, requiresReview
    // So don't include them

    return this.prisma.assignment.create({
      data: assignmentData,
    });
  }

  async getAssignments(filter: AssignmentFilterDto, orgId: string) {
    const where: any = {
      module: {
        course: {
          orgId,
        },
      },
    };

    if (filter.moduleId) {
      where.moduleId = filter.moduleId;
    }

    // Note: 'status' field doesn't exist in Assignment model
    // Remove status filter if not in schema
    // if (filter.status) {
    //   where.status = filter.status;
    // }

    if (filter.dueBefore) {
      where.dueDate = {
        ...(where.dueDate || {}),
        lte: new Date(filter.dueBefore),
      };
    }

    if (filter.dueAfter) {
      where.dueDate = {
        ...(where.dueDate || {}),
        gte: new Date(filter.dueAfter),
      };
    }

    const assignments = await this.prisma.assignment.findMany({
      where,
      include: {
        module: {
          include: {
            course: true,
          },
        },
        submissions: {
          select: {
            id: true,
            grade: true,
          },
        },
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return assignments.map(assignment => ({
      ...assignment,
      submissionCount: assignment._count.submissions,
      gradedCount: assignment.submissions.filter(s => s.grade !== null).length,
    }));
  }

  async getAssignment(id: string, orgId: string) {
    const assignment = await this.prisma.assignment.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
      include: {
        module: {
          include: {
            course: true,
          },
        },
        attachments: true,
        submissions: {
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
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    return assignment;
  }

  async updateAssignment(id: string, data: UpdateAssignmentDto, userId: string, orgId: string) {
    const assignment = await this.prisma.assignment.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    const updateData: any = {};

    // Only include fields that exist in schema
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.totalMarks !== undefined) updateData.totalMarks = data.totalMarks;
    if (data.dueDate !== undefined) updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;

    // Note: Remove these fields as they don't exist in schema:
    // - instructions, status, allowLateSubmission, latePenalty, allowResubmission

    return this.prisma.assignment.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteAssignment(id: string, orgId: string) {
    const assignment = await this.prisma.assignment.findFirst({
      where: {
        id,
        module: {
          course: {
            orgId,
          },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    await this.prisma.assignment.delete({
      where: { id },
    });

    return { message: 'Assignment deleted successfully' };
  }

  async submitAssignment(assignmentId: string, userId: string, data: SubmitAssignmentDto) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        module: {
          include: {
            course: {
              include: {
                enrollments: {
                  where: {
                    userId,
                    status: 'ACTIVE',
                  },
                },
              },
            },
          },
        },
        submissions: {
          where: { userId },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    // Check if user is enrolled in the course
    if (assignment.module.course.enrollments.length === 0) {
      throw new ForbiddenException('You are not enrolled in this course');
    }

    // Check due date (simplified - no late submission settings in schema)
    const now = new Date();
    if (assignment.dueDate && now > assignment.dueDate) {
      // Can still submit, but mark as late if needed
      console.log('Assignment submitted after due date');
    }

    // Check existing submissions
    if (assignment.submissions.length > 0) {
      // Already submitted - can update if needed
      // Note: Your schema doesn't have allowResubmission field
      console.log('User has already submitted this assignment');
    }

    const submissionData: any = {
      assignmentId,
      userId,
      submittedAt: now,
    };

    // Add fileUrl if provided
    if (data.fileUrls && data.fileUrls.length > 0) {
      submissionData.fileUrl = data.fileUrls[0];
    }

    // Note: textSubmission field doesn't exist in AssignmentSubmission model
    // if (data.textSubmission) {
    //   submissionData.textSubmission = data.textSubmission;
    // }

    const submission = await this.prisma.assignmentSubmission.create({
      data: submissionData,
      include: {
        assignment: true,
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

    return submission;
  }

  async getAssignmentSubmissions(assignmentId: string, orgId: string) {
    const assignment = await this.prisma.assignment.findFirst({
      where: {
        id: assignmentId,
        module: {
          course: {
            orgId,
          },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    const submissions = await this.prisma.assignmentSubmission.findMany({
      where: { assignmentId },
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
      orderBy: {
        submittedAt: 'desc',
      },
    });

    return submissions;
  }

  async getSubmission(submissionId: string, userId: string) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: {
          include: {
            module: {
              include: {
                course: true,
              },
            },
          },
        },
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

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    // Check if user owns the submission or is an instructor
    if (submission.userId !== userId) {
      const isInstructor = await this.prisma.courseInstructor.findFirst({
        where: {
          courseId: submission.assignment.module.course.id,
          userId,
        },
      });

      if (!isInstructor) {
        throw new ForbiddenException('You do not have permission to view this submission');
      }
    }

    return submission;
  }

  async gradeSubmission(submissionId: string, data: GradeAssignmentDto, graderId: string) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: {
          include: {
            module: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!submission) {
      throw new NotFoundException('Submission not found');
    }

    // Check if grader is instructor
    const isInstructor = await this.prisma.courseInstructor.findFirst({
      where: {
        courseId: submission.assignment.module.course.id,
        userId: graderId,
      },
    });

    if (!isInstructor) {
      throw new ForbiddenException('Only instructors can grade assignments');
    }

    // Validate score (if assignment has totalMarks)
    if (submission.assignment.totalMarks && data.score > submission.assignment.totalMarks) {
      throw new BadRequestException(`Score cannot exceed ${submission.assignment.totalMarks}`);
    }

    return this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        grade: data.score,
        feedback: data.feedback,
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
    });
  }

  async getModuleAssignments(moduleId: string, userId: string, orgId: string) {
    const module = await this.prisma.courseModule.findFirst({
      where: {
        id: moduleId,
        course: {
          orgId,
        },
      },
    });

    if (!module) {
      throw new NotFoundException('Module not found');
    }

    const assignments = await this.prisma.assignment.findMany({
      where: { moduleId },
      include: {
        submissions: {
          where: { userId },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return assignments.map(assignment => ({
      ...assignment,
      userSubmission: assignment.submissions[0] || null,
    }));
  }

  async getStudentSubmissions(userId: string, courseId?: string) {
    const where: any = { userId };
    
    if (courseId) {
      where.assignment = {
        module: {
          courseId,
        },
      };
    }

    const submissions = await this.prisma.assignmentSubmission.findMany({
      where,
      include: {
        assignment: {
          include: {
            module: {
              include: {
                course: true,
              },
            },
          },
        },
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });

    return submissions;
  }

  // Additional utility methods
  async getAssignmentStatistics(assignmentId: string, orgId: string) {
    const assignment = await this.getAssignment(assignmentId, orgId);
    
    const submissions = await this.prisma.assignmentSubmission.findMany({
      where: { assignmentId },
      select: {
        grade: true,
      },
    });

    const grades = submissions.filter(s => s.grade !== null).map(s => s.grade!);
    
    const stats = {
      totalSubmissions: submissions.length,
      gradedSubmissions: grades.length,
      averageGrade: grades.length > 0 ? grades.reduce((a, b) => a + b, 0) / grades.length : 0,
      highestGrade: grades.length > 0 ? Math.max(...grades) : 0,
      lowestGrade: grades.length > 0 ? Math.min(...grades) : 0,
    };

    return {
      assignment,
      statistics: stats,
    };
  }

  async getStudentPerformance(userId: string, courseId?: string) {
    const where: any = { userId };
    
    if (courseId) {
      where.assignment = {
        module: {
          courseId,
        },
      };
    }

    const submissions = await this.prisma.assignmentSubmission.findMany({
      where,
      include: {
        assignment: {
          select: {
            title: true,
            totalMarks: true,
            module: {
              select: {
                title: true,
                course: {
                  select: {
                    title: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const performance = submissions.map(sub => ({
      assignmentId: sub.assignmentId,
      assignmentTitle: sub.assignment.title,
      moduleTitle: sub.assignment.module.title,
      courseTitle: sub.assignment.module.course.title,
      grade: sub.grade,
      totalMarks: sub.assignment.totalMarks,
      percentage: sub.grade && sub.assignment.totalMarks 
        ? (sub.grade / sub.assignment.totalMarks) * 100 
        : null,
      submittedAt: sub.submittedAt,
      feedback: sub.feedback,
    }));

    const overallStats = {
      totalAssignments: performance.length,
      gradedAssignments: performance.filter(p => p.grade !== null).length,
      averagePercentage: performance.filter(p => p.percentage !== null)
        .reduce((acc, p) => acc + p.percentage!, 0) / 
        performance.filter(p => p.percentage !== null).length || 0,
    };

    return {
      performance,
      overallStats,
    };
  }
}