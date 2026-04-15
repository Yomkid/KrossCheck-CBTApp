import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { AttachQuestionDto } from './dto/attach-question.dto';

@Injectable()
export class ExamQuestionsService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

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
      // orgId: exam.orgId,
      orgId: exam.orgId || undefined,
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
      // orgId: eq.exam.orgId,
      orgId: eq.exam.orgId || undefined,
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
      orgId: eq.exam.orgId || undefined,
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

  async attachBulk(examId: string, questionDtos: AttachQuestionDto[], userId: string, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

    // Get all question IDs from the DTOs
    const questionIds = questionDtos.map(dto => dto.questionId);

    // Fetch all questions in one query
    const questions = await this.prisma.question.findMany({
      where: { id: { in: questionIds } },
    });

    // Check if all questions exist
    const foundQuestionIds = questions.map(q => q.id);
    const missingQuestionIds = questionIds.filter(id => !foundQuestionIds.includes(id));

    if (missingQuestionIds.length > 0) {
      throw new NotFoundException(`Questions not found: ${missingQuestionIds.join(', ')}`);
    }

    // Check if questions belong to the same org or are global
    const invalidQuestions = questions.filter(q => q.orgId && q.orgId !== exam.orgId);
    if (invalidQuestions.length > 0) {
      throw new ForbiddenException(`Questions do not belong to this organization: ${invalidQuestions.map(q => q.id).join(', ')}`);
    }

    // Check for duplicates in the current exam
    const existingExamQuestions = await this.prisma.examQuestion.findMany({
      where: {
        examId,
        questionId: { in: questionIds }
      },
    });

    const duplicateQuestionIds = existingExamQuestions.map(eq => eq.questionId);
    if (duplicateQuestionIds.length > 0) {
      throw new BadRequestException(`Questions already attached to exam: ${duplicateQuestionIds.join(', ')}`);
    }

    // Get current max order to calculate new orders
    const maxOrderResult = await this.prisma.examQuestion.aggregate({
      where: { examId },
      _max: { order: true },
    });

    const maxOrder = maxOrderResult._max.order ?? 0;
    let currentOrder = maxOrder + 1;

    // Prepare data for bulk create
    const examQuestionsData = questionDtos.map(dto => {
      const question = questions.find(q => q.id === dto.questionId);

      return {
        examId,
        questionId: dto.questionId,
        order: dto.order && dto.order > 0 ? dto.order : currentOrder++,
        points: dto.points ?? 1,
      };
    });

    // Perform bulk create
    const createdExamQuestions = await this.prisma.examQuestion.createMany({
      data: examQuestionsData,
    });

    // Fetch the created exam questions with question details
    const createdRecords = await this.prisma.examQuestion.findMany({
      where: {
        examId,
        questionId: { in: questionIds }
      },
      include: { question: true },
      orderBy: { order: 'asc' },
    });

    // Create audit logs for each attached question
    for (const eq of createdRecords) {
      await this.audit.log({
        // orgId: exam.orgId,
        orgId: exam.orgId || undefined,
        userId,
        action: 'EXAM_QUESTION_ATTACHED',
        entityType: 'ExamQuestion',
        entityId: eq.id,
        entityName: eq.question?.text?.slice(0, 80) ?? eq.questionId,
        metadata: { order: eq.order, points: eq.points },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        notify: false,
        mail: false,
      });
    }

    return createdRecords;
  }
}
