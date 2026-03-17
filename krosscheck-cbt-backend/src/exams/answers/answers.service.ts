import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class AnswersService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

  // ─────────────────────────────────────────────────────────────────────────
  // submitAnswer  (org-scoped exam)
  // ─────────────────────────────────────────────────────────────────────────

  async submitAnswer(
    orgId:      string,
    examId:     string,
    attemptId:  string,
    userId:     string,
    questionId: string,
    response:   any,
    req?:       any
  ) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where:   { id: attemptId },
      include: { exam: true },
    });

    if (!attempt || attempt.examId !== examId || attempt.exam.orgId !== orgId) {
      throw new NotFoundException('Attempt not found');
    }
    if (attempt.userId !== userId)         throw new BadRequestException('You do not own this attempt');
    if (attempt.status !== 'IN_PROGRESS')  throw new BadRequestException('Attempt is not in progress');

    // ── Assignment check ──────────────────────────────────────────────────
    // Prevent submitting answers for questions outside the assigned set.
    this._assertQuestionAssigned(attempt, questionId);

    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundException('Question not found');
    if (question.orgId && question.orgId !== orgId) {
      throw new BadRequestException('Question does not belong to this org');
    }

    const isCorrect = this.validateAnswer(question, response);
    const saved     = await this._upsertAnswer(attemptId, questionId, response, isCorrect);

    await this.audit.log({
      orgId, userId,
      action:     'ANSWER_SUBMITTED',
      entityType: 'Answer',
      entityId:   saved.id,
      entityName: question.text?.slice(0, 80) ?? questionId,
      metadata:   { questionId, isCorrect, submittedAnswer: response, correctAnswer: question.correctAnswer, questionType: question.type },
      ipAddress:  req?.ip,
      userAgent:  req?.headers?.['user-agent'],
      notify: false, mail: false,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // submitPublicAnswer  (public exam)
  // ─────────────────────────────────────────────────────────────────────────

  async submitPublicAnswer(
    attemptId:  string,
    userId:     string,
    questionId: string,
    response:   any,
    req?:       any
  ) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: { select: { id: true, orgId: true, isPublic: true, status: true, title: true } },
      },
    });

    if (!attempt)                                throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId)               throw new BadRequestException('You do not own this attempt');
    if (attempt.status !== 'IN_PROGRESS')        throw new BadRequestException('Attempt is not in progress');
    if (!attempt.exam.isPublic)                  throw new BadRequestException('This exam is not public');
    if (attempt.exam.status !== 'PUBLISHED')     throw new BadRequestException('Exam is not published');

    // ── Assignment check ──────────────────────────────────────────────────
    this._assertQuestionAssigned(attempt, questionId);

    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question) throw new NotFoundException('Question not found');

    const isCorrect = this.validateAnswer(question, response);
    const saved     = await this._upsertAnswer(attemptId, questionId, response, isCorrect);

    await this.audit.log({
      orgId:      attempt.exam.orgId,
      userId,
      action:     'ANSWER_SUBMITTED_PUBLIC',
      entityType: 'Answer',
      entityId:   saved.id,
      entityName: question.text?.slice(0, 80) ?? questionId,
      metadata:   { questionId, isCorrect, submittedAnswer: response, correctAnswer: question.correctAnswer, questionType: question.type, isPublicExam: true },
      ipAddress:  req?.ip,
      userAgent:  req?.headers?.['user-agent'],
      notify: false, mail: false,
    });

    return saved;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // listAttemptAnswers / listPublicAttemptAnswers — unchanged
  // ─────────────────────────────────────────────────────────────────────────

  async listAttemptAnswers(attemptId: string, userId?: string, orgId?: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where:   { id: attemptId },
      include: { exam: true },
    });

    if (!attempt)                                           throw new NotFoundException('Attempt not found');
    if (userId && attempt.userId !== userId)                throw new BadRequestException('You do not own this attempt');
    if (orgId  && attempt.exam.orgId !== orgId)             throw new BadRequestException('Exam does not belong to this organization');

    const includeCorrectAnswer = attempt.status === 'COMPLETED';

    return this.prisma.answer.findMany({
      where:   { attemptId },
      include: {
        question: {
          select: {
            id: true, text: true, type: true, options: true,
            media: true, difficulty: true, tags: true, explanation: true,
            correctAnswer: includeCorrectAnswer,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async listPublicAttemptAnswers(attemptId: string, userId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where:   { id: attemptId },
      include: { exam: { select: { isPublic: true, status: true, orgId: true } } },
    });

    if (!attempt)                                throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId)               throw new BadRequestException('You do not own this attempt');
    if (!attempt.exam.isPublic)                  throw new BadRequestException('This exam is not public');
    if (attempt.exam.status !== 'PUBLISHED')     throw new BadRequestException('Exam is not published');

    const includeCorrectAnswer = attempt.status === 'COMPLETED';

    return this.prisma.answer.findMany({
      where:   { attemptId },
      include: {
        question: {
          select: {
            id: true, text: true, type: true, options: true,
            media: true, difficulty: true, tags: true, explanation: true,
            correctAnswer: includeCorrectAnswer,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // getAnswerStats — unchanged
  // ─────────────────────────────────────────────────────────────────────────

  async getAnswerStats(questionId: string) {
    const answers = await this.prisma.answer.findMany({ where: { questionId } });
    const total   = answers.length;
    const correct = answers.filter(a => a.isCorrect).length;
    return { total, correct, incorrect: total - correct, accuracy: total > 0 ? (correct / total) * 100 : 0 };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Throws if the question was not part of the assigned set for this attempt.
   * Reads assignedQuestionIds from attempt.metadata (set by AttemptsService.startAttempt).
   *
   * If metadata has no assignedQuestionIds (legacy attempts before randomisation
   * was added), the check is skipped — backwards compatible.
   */
  private _assertQuestionAssigned(attempt: any, questionId: string) {
    const meta: any = attempt.metadata;
    const assigned: string[] | undefined = meta?.assignedQuestionIds;

    // Legacy attempt (created before this feature) — skip check
    if (!assigned || assigned.length === 0) return;

    if (!assigned.includes(questionId)) {
      throw new BadRequestException(
        'This question was not assigned to your attempt'
      );
    }
  }

  /** Upsert an Answer row */
  private async _upsertAnswer(
    attemptId:  string,
    questionId: string,
    response:   any,
    isCorrect:  boolean
  ) {
    const existing = await this.prisma.answer.findFirst({ where: { attemptId, questionId } });

    if (existing) {
      return this.prisma.answer.update({
        where: { id: existing.id },
        data:  { response, isCorrect },
      });
    }

    return this.prisma.answer.create({
      data: { attemptId, questionId, response, isCorrect },
    });
  }

  /** Validate whether the submitted answer is correct */
  validateAnswer(question: any, submittedAnswer: any): boolean {
    if (!question.correctAnswer || question.correctAnswer.length === 0) return false;

    let normalizedSubmitted: string;

    if (typeof submittedAnswer === 'object' && submittedAnswer !== null) {
      if (submittedAnswer.selectedOption !== undefined) {
        normalizedSubmitted = String(submittedAnswer.selectedOption).toLowerCase().trim();
      } else if (Array.isArray(submittedAnswer.selectedOptions)) {
        normalizedSubmitted = '';
      } else {
        normalizedSubmitted = String(submittedAnswer).toLowerCase().trim();
      }
    } else {
      normalizedSubmitted = String(submittedAnswer).toLowerCase().trim();
    }

    const correctAnswers = question.correctAnswer.map((ca: any) => String(ca).toLowerCase().trim());

    switch (question.type) {
      case 'MULTIPLE_CHOICE':
      case 'TRUE_FALSE':
        return correctAnswers.includes(normalizedSubmitted);

      case 'MULTIPLE_RESPONSE': {
        const submittedArray = Array.isArray(submittedAnswer?.selectedOptions)
          ? submittedAnswer.selectedOptions.map((s: any) => String(s).toLowerCase().trim())
          : Array.isArray(submittedAnswer)
            ? submittedAnswer.map((s: any) => String(s).toLowerCase().trim())
            : [];
        return (
          correctAnswers.length === submittedArray.length &&
          correctAnswers.every((ca: string) => submittedArray.includes(ca))
        );
      }

      case 'SHORT_ANSWER':
        return correctAnswers.some((ca: string) =>
          normalizedSubmitted.includes(ca) || ca.includes(normalizedSubmitted)
        );

      default:
        return correctAnswers.includes(normalizedSubmitted);
    }
  }
}