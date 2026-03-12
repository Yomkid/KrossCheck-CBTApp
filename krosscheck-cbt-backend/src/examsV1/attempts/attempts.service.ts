import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { AuditLogsService } from "src/audit-logs/audit-logs.service";
import { PrismaService } from "src/prisma/prisma.service";
import { StartAttemptDto } from "./dto/start-attempt.dto";

@Injectable()
export class AttemptsService {
 
  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

  /** Start a new attempt - orgId is optional */
  async startAttempt(examId: string, userId: string, orgId?: string, dto?: StartAttemptDto, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    // For private exams, verify org access
    if (!exam.isPublic && orgId && exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found');
    }

    // Rest of validation (published status, max attempts) remains the same
    if (exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    if (typeof exam.maxAttempts === 'number') {
      const count = await this.prisma.examAttempt.count({
        where: { examId, userId, status: 'COMPLETED' },
      });
      if (exam.maxAttempts > 0 && count >= exam.maxAttempts) {
        throw new BadRequestException('Maximum attempts reached for this exam');
      }
    }

    const attempt = await this.prisma.examAttempt.create({
      data: {
        examId,
        userId,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
      },
    });

    // Audit with available orgId (could be null for public exams)
    await this.audit.log({
      orgId: exam.isPublic ? undefined : exam.orgId, // Use undefined instead of null
      userId,
      action: exam.isPublic ? 'ATTEMPT_STARTED_PUBLIC' : 'ATTEMPT_STARTED',
      entityType: 'ExamAttempt',
      entityId: attempt.id,
      entityName: exam.title,
      metadata: { examId, isPublic: exam.isPublic },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return attempt;
  }

  /** Get an attempt - no org validation needed */
  async getAttempt(attemptId: string, userId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true, exam: true, result: true },
    });

    if (!attempt) throw new NotFoundException('Attempt not found');

    // Only the attempt owner can access it
    if (attempt.userId !== userId) {
      throw new NotFoundException('Attempt not found');
    }

    return attempt;
  }

  /** List attempts - orgId is optional */
  async listExamAttempts(examId: string, userId: string, orgId?: string, asAdmin = false) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    // For private exams, verify org access
    if (!exam.isPublic && orgId && exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found');
    }

    const where: any = { examId };
    if (!asAdmin) where.userId = userId;

    return this.prisma.examAttempt.findMany({
      where,
      include: { result: true },
      orderBy: { startedAt: 'desc' },
    });
  }
}