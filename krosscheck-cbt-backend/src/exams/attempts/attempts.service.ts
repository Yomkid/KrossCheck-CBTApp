import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { StartAttemptDto } from './dto/start-attempt.dto';

@Injectable()
export class AttemptsService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

  /** Start a new attempt for a user on an exam */
  async startAttempt(orgId: string, examId: string, userId: string, dto?: StartAttemptDto, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam || exam.orgId !== orgId) throw new NotFoundException('Exam not found');

    // Check published status & allowed attempts
    if (exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    // Count previous completed attempts if maxAttempts is set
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

    await this.audit.log({
      orgId,
      userId,
      action: 'ATTEMPT_STARTED',
      entityType: 'ExamAttempt',
      entityId: attempt.id,
      entityName: exam.title,
      metadata: { examId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return attempt;
  }

  /** Get an attempt (with answers) */
  async getAttempt(orgId: string, attemptId: string, userId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true, exam: true, result: true },
    });
    if (!attempt || attempt.exam.orgId !== orgId) throw new NotFoundException('Attempt not found');
    // allow only owner or admins? For now restrict to attempt owner or role permission handled by controller/guards
    if (attempt.userId !== userId) {
      // controllers with guards should prevent unauthorized access; still be defensive
      throw new NotFoundException('Attempt not found');
    }
    return attempt;
  }

  /** List attempts for an exam by the requesting user (or admins could see all) */
  // async listExamAttempts(orgId: string, examId: string, userId: string, asAdmin = false) {
  //   const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
  //   if (!exam || exam.orgId !== orgId) throw new NotFoundException('Exam not found');

  //   const where: any = { examId };
  //   if (!asAdmin) where.userId = userId;

  //   return this.prisma.examAttempt.findMany({
  //     where,
  //     include: { result: true },
  //     orderBy: { startedAt: 'desc' },
  //   });
  // }

  async listExamAttempts(orgId: string | null, examId: string, userId: string, asAdmin = false) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    // ✅ Skip org validation for public exams
    if (!exam.isPublic && orgId && exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found for this organization');
    }

    const where: any = { examId };
    if (!asAdmin) where.userId = userId;

    return this.prisma.examAttempt.findMany({
      where,
      include: { result: true },
      orderBy: { startedAt: 'desc' },
    });
  }



  async startPublicAttempt(examId: string, userId: string, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    // ✅ Allow public exams only
    if (!exam.isPublic) throw new BadRequestException('This exam is not public');

    // ✅ Same validations as private exams
    if (exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    if (typeof exam.maxAttempts === 'number') {
      const count = await this.prisma.examAttempt.count({
        where: { examId, userId, status: 'COMPLETED' },
      });
      if (exam.maxAttempts > 0 && count >= exam.maxAttempts) {
        throw new BadRequestException('Maximum attempts reached');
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

    // ✅ Optional audit (no orgId)
    await this.audit.log({
      orgId: exam.orgId,
      userId,
      action: 'ATTEMPT_STARTED_PUBLIC',
      entityType: 'ExamAttempt',
      entityId: attempt.id,
      entityName: exam.title,
      metadata: { examId, isPublic: true },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });

    return attempt;
  }

}
