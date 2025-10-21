import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class AnswersService {
  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

  /** Submit or update an answer for a question in an attempt */
  async submitAnswer(
    orgId: string,
    examId: string,
    attemptId: string,
    userId: string,
    questionId: string,
    response: any,
    req?: any
  ) {
    // Validate attempt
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

    // Get question with correct answer
    const question = await this.prisma.question.findUnique({
      where: { id: questionId }
    });

    if (!question) throw new NotFoundException('Question not found');

    // Ensure question belongs to same org or is global
    if (question.orgId && question.orgId !== orgId) {
      throw new BadRequestException('Question does not belong to this org');
    }

    // ✅ VALIDATE IF ANSWER IS CORRECT
    const isCorrect = this.validateAnswer(question, response);

    console.log('🔍 ANSWER VALIDATION:');
    console.log('Question ID:', questionId);
    console.log('Question Type:', question.type);
    console.log('Submitted Response:', response);
    console.log('Correct Answer:', question.correctAnswer);
    console.log('Is Correct?', isCorrect);

    // Upsert answer
    const existing = await this.prisma.answer.findFirst({
      where: { attemptId, questionId },
    });

    let saved;
    if (existing) {
      saved = await this.prisma.answer.update({
        where: { id: existing.id },
        data: {
          response,
          isCorrect, // ✅ Store whether answer is correct
        },
      });
    } else {
      saved = await this.prisma.answer.create({
        data: {
          attemptId,
          questionId,
          response,
          isCorrect, // ✅ Store whether answer is correct
        },
      });
    }

    // Audit log
    await this.audit.log({
      orgId,
      userId,
      action: 'ANSWER_SUBMITTED',
      entityType: 'Answer',
      entityId: saved.id,
      entityName: question.text?.slice(0, 80) ?? questionId,
      metadata: {
        questionId,
        isCorrect,
        submittedAnswer: response,
        correctAnswer: question.correctAnswer,
        questionType: question.type
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return saved;
  }

  /** List answers for an attempt */
  /** List answers for an attempt */
async listAttemptAnswers(attemptId: string, userId?: string, orgId?: string) {
  // First verify the attempt
  const attempt = await this.prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });
  
  if (!attempt) {
    throw new NotFoundException('Attempt not found');
  }

  // If userId is provided, verify ownership
  if (userId && attempt.userId !== userId) {
    throw new BadRequestException('You do not own this attempt');
  }

  // If orgId is provided, verify organization
  if (orgId && attempt.exam.orgId !== orgId) {
    throw new BadRequestException('Exam does not belong to this organization');
  }

  // ✅ IMPORTANT: Only include correctAnswer if attempt is completed
  const includeCorrectAnswer = attempt.status === 'COMPLETED';

  return this.prisma.answer.findMany({ 
    where: { attemptId },
    include: {
      question: {
        select: {
          id: true,
          text: true,
          type: true,
          options: true,
          media: true,
          difficulty: true,
          tags: true,
          explanation: true,
          // ✅ Conditionally include correctAnswer
          correctAnswer: includeCorrectAnswer,
        }
      }
    },
    orderBy: { createdAt: 'asc' }
  });
}

  /** ✅ Validate if submitted answer matches correct answer */
  private validateAnswer(question: any, submittedAnswer: any): boolean {
    if (!question.correctAnswer || question.correctAnswer.length === 0) {
      return false;
    }

    console.log('🎯 VALIDATING ANSWER:');
    console.log('Question Type:', question.type);
    console.log('Correct Answer Array:', question.correctAnswer);
    console.log('Submitted Answer:', submittedAnswer);

    // Convert correct answer array to comparable strings
    const correctAnswers = question.correctAnswer.map((ca: any) =>
      String(ca).toLowerCase().trim()
    );

    // Convert submitted answer to comparable string
    const submitted = String(submittedAnswer).toLowerCase().trim();

    console.log('Normalized Correct Answers:', correctAnswers);
    console.log('Normalized Submitted Answer:', submitted);

    // Handle different question types
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        // For multiple choice, check if submitted answer matches any correct answer
        // Since correctAnswer is an array, we check if it includes the submitted answer
        const isValid = correctAnswers.includes(submitted);
        console.log('Multiple Choice Validation Result:', isValid);
        return isValid;

      case 'MULTIPLE_RESPONSE':
        // For multiple response questions, submittedAnswer should be an array
        // and should match all correct answers (order doesn't matter)
        if (!Array.isArray(submittedAnswer)) {
          return false;
        }
        const submittedArray = submittedAnswer.map((sa: any) =>
          String(sa).toLowerCase().trim()
        );
        const multipleResponseValid =
          correctAnswers.length === submittedArray.length &&
          correctAnswers.every(ca => submittedArray.includes(ca));
        console.log('Multiple Response Validation Result:', multipleResponseValid);
        return multipleResponseValid;

      case 'TRUE_FALSE':
        // For true/false, direct comparison
        const tfValid = correctAnswers[0] === submitted;
        console.log('True/False Validation Result:', tfValid);
        return tfValid;

      case 'SHORT_ANSWER':
        // For short answer, allow partial matching (case insensitive)
        const shortAnswerValid = correctAnswers.some(ca =>
          submitted.includes(ca) || ca.includes(submitted)
        );
        console.log('Short Answer Validation Result:', shortAnswerValid);
        return shortAnswerValid;

      default:
        // Default: check if submitted answer matches any correct answer
        const defaultValid = correctAnswers.includes(submitted);
        console.log('Default Validation Result:', defaultValid);
        return defaultValid;
    }
  }

  /** ✅ Optional: Get answer statistics for a question */
  async getAnswerStats(questionId: string) {
    const answers = await this.prisma.answer.findMany({
      where: { questionId },
    });

    const total = answers.length;
    const correct = answers.filter(a => a.isCorrect).length;
    const incorrect = total - correct;

    return {
      total,
      correct,
      incorrect,
      accuracy: total > 0 ? (correct / total) * 100 : 0,
    };
  }





  /** ✅ NEW: Submit or update an answer for a public exam attempt */
  async submitPublicAnswer(
    attemptId: string,
    userId: string,
    questionId: string,
    response: any,
    req?: any
  ) {
    // Validate attempt for public exam
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          select: {
            id: true,
            orgId: true,
            isPublic: true,
            status: true,
            title: true
          }
        }
      },
    });

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    // Check if user owns this attempt
    if (attempt.userId !== userId) {
      throw new BadRequestException('You do not own this attempt');
    }

    // Check if attempt is in progress
    if (attempt.status !== 'IN_PROGRESS') {
      throw new BadRequestException('Attempt is not in progress');
    }

    // Check if exam is public and published
    if (!attempt.exam.isPublic) {
      throw new BadRequestException('This exam is not public');
    }

    if (attempt.exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    // Get question with correct answer
    const question = await this.prisma.question.findUnique({
      where: { id: questionId }
    });

    if (!question) throw new NotFoundException('Question not found');

    // For public exams, allow any question (no org validation)
    // This allows public exams to use questions from any organization

    // ✅ VALIDATE IF ANSWER IS CORRECT (same logic as before)
    const isCorrect = this.validateAnswer(question, response);

    console.log('🔍 PUBLIC ANSWER VALIDATION:');
    console.log('Question ID:', questionId);
    console.log('Question Type:', question.type);
    console.log('Submitted Response:', response);
    console.log('Correct Answer:', question.correctAnswer);
    console.log('Is Correct?', isCorrect);

    // Upsert answer (same logic as before)
    const existing = await this.prisma.answer.findFirst({
      where: { attemptId, questionId },
    });

    let saved;
    if (existing) {
      saved = await this.prisma.answer.update({
        where: { id: existing.id },
        data: {
          response,
          isCorrect,
        },
      });
    } else {
      saved = await this.prisma.answer.create({
        data: {
          attemptId,
          questionId,
          response,
          isCorrect,
        },
      });
    }

    // Audit log (use exam's orgId for audit)
    await this.audit.log({
      orgId: attempt.exam.orgId, // Use the exam's org for audit
      userId,
      action: 'ANSWER_SUBMITTED_PUBLIC',
      entityType: 'Answer',
      entityId: saved.id,
      entityName: question.text?.slice(0, 80) ?? questionId,
      metadata: {
        questionId,
        isCorrect,
        submittedAnswer: response,
        correctAnswer: question.correctAnswer,
        questionType: question.type,
        isPublicExam: true
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return saved;
  }

  /** ✅ NEW: List answers for a public exam attempt */
  async listPublicAttemptAnswers(attemptId: string, userId: string) {
    // First verify the attempt exists and user has access
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          select: {
            isPublic: true,
            status: true,
            orgId: true
          }
        }
      }
    });

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    // Check if user owns this attempt
    if (attempt.userId !== userId) {
      throw new BadRequestException('You do not own this attempt');
    }

    // Check if exam is public and published
    if (!attempt.exam.isPublic) {
      throw new BadRequestException('This exam is not public');
    }

    if (attempt.exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    // ✅ IMPORTANT: Only include correctAnswer if attempt is completed
    // This prevents cheating during the exam
    const includeCorrectAnswer = attempt.status === 'COMPLETED';

    // Return answers
    return this.prisma.answer.findMany({
      where: { attemptId },
      include: {
        question: {
          select: {
            id: true,
            text: true,
            type: true,
            options: true,
            media: true,
            difficulty: true,
            tags: true,
            explanation: true,
            // ✅ Conditionally include correctAnswer only for completed attempts
            correctAnswer: includeCorrectAnswer,
          }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
  }
}