import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class ExamQuestionsService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) {}

  async list(examId: string) {
    const eqs = await this.prisma.examQuestion.findMany({
      where: { examId },
      include: { question: true },
      orderBy: { order: 'asc' },
    });

    return eqs;
  }

  async attach(examId: string, questionId: string, userId: string, data: { order?: number; points?: number }, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundException('Question not found');

    // ensure question belongs to same org or is global (if your design allows)
    if (question.orgId && question.orgId !== exam.orgId) {
      throw new ForbiddenException('Question does not belong to this organization');
    }

    // check duplicate
    const existing = await this.prisma.examQuestion.findFirst({ where: { examId, questionId } });
    if (existing) throw new BadRequestException('Question already attached to exam');

    // compute order: if not provided, place at end
    let order = data.order ?? 0;
    if (!order || order <= 0) {
      const max = await this.prisma.examQuestion.aggregate({
        where: { examId },
        _max: { order: true },
      });
      order = (max._max.order ?? 0) + 1;
    }

    const eq = await this.prisma.examQuestion.create({
      data: {
        examId,
        questionId,
        order,
        points: data.points ?? 1,
      },
      include: { question: true },
    });

    await this.audit.log({
      orgId: exam.orgId,
      userId,
      action: 'EXAM_QUESTION_ATTACHED',
      entityType: 'ExamQuestion',
      entityId: eq.id,
      entityName: eq.question?.text?.slice(0, 80) ?? questionId,
      metadata: { order: eq.order, points: eq.points },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return eq;
  }

  async update(examId: string, examQuestionId: string, userId: string, data: { order?: number; points?: number }, req?: any) {
    const eq = await this.prisma.examQuestion.findUnique({ where: { id: examQuestionId }, include: { exam: true, question: true } });
    if (!eq || eq.examId !== examId) throw new NotFoundException('Exam question not found');

    const updated = await this.prisma.examQuestion.update({
      where: { id: examQuestionId },
      data: {
        order: data.order ?? eq.order,
        points: data.points ?? eq.points,
      },
      include: { question: true },
    });

    await this.audit.log({
      orgId: eq.exam.orgId,
      userId,
      action: 'EXAM_QUESTION_UPDATED',
      entityType: 'ExamQuestion',
      entityId: updated.id,
      entityName: updated.question?.text?.slice(0, 80),
      metadata: { order: updated.order, points: updated.points },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return updated;
  }

  async remove(examId: string, examQuestionId: string, userId: string, req?: any) {
    const eq = await this.prisma.examQuestion.findUnique({ where: { id: examQuestionId }, include: { exam: true, question: true } });
    if (!eq || eq.examId !== examId) throw new NotFoundException('Exam question not found');

    await this.prisma.examQuestion.delete({ where: { id: examQuestionId } });

    await this.audit.log({
      orgId: eq.exam.orgId,
      userId,
      action: 'EXAM_QUESTION_REMOVED',
      entityType: 'ExamQuestion',
      entityId: examQuestionId,
      entityName: eq.question?.text?.slice(0, 80),
      metadata: {},
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }
}
