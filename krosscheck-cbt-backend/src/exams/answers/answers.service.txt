import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class AnswersService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) {}

  /** Submit or update an answer for a question in an attempt */
  async submitAnswer(orgId: string, examId: string, attemptId: string, userId: string, questionId: string, response: any, req?: any) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { exam: true },
    });
    if (!attempt || attempt.examId !== examId || attempt.exam.orgId !== orgId) {
      throw new NotFoundException('Attempt not found');
    }
    if (attempt.userId !== userId) {
      throw new BadRequestException('You do not own this attempt');
    }
    if (attempt.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Attempt is not in progress');
    }

    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundException('Question not found');

    // Ensure question belongs to same org or is global
    if (question.orgId && question.orgId !== orgId) throw new BadRequestException('Question does not belong to this org');

    // Upsert answer: If your Answer model allows multiple answers per attempt/question, use findFirst
    // We'll try to find if an answer exists for this attempt-question and update, else create
    const existing = await this.prisma.answer.findFirst({
      where: { attemptId, questionId },
    });

    let saved;
    if (existing) {
      saved = await this.prisma.answer.update({
        where: { id: existing.id },
        data: { response, createdAt: existing.createdAt }, // keep createdAt
      });
    } else {
      saved = await this.prisma.answer.create({
        data: {
          attemptId,
          questionId,
          response,
        },
      });
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'ANSWER_SUBMITTED',
      entityType: 'Answer',
      entityId: saved.id,
      entityName: question.text?.slice(0, 80) ?? questionId,
      metadata: { questionId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return saved;
  }

  /** List answers for an attempt */
  async listAttemptAnswers(attemptId: string) {
    return this.prisma.answer.findMany({ where: { attemptId } });
  }
}
