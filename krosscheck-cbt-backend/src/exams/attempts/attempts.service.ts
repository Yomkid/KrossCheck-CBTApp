import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { AuditLogsService } from "src/audit-logs/audit-logs.service";
import { PrismaService } from "src/prisma/prisma.service";
import { StartAttemptDto } from "./dto/start-attempt.dto";

// ─── Fisher-Yates shuffle (in-place, returns array) ──────────────────────────
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

@Injectable()
export class AttemptsService {

  constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

  // ─────────────────────────────────────────────────────────────────────────
  // startAttempt
  //
  // 1. Validates exam exists, is published, max attempts not exceeded
  // 2. Loads all ExamQuestion rows for this exam
  // 3. Shuffles them with Fisher-Yates
  // 4. Slices to exam.questionLimit (or keeps all if null / under limit)
  // 5. Stores assigned questionIds in attempt.metadata
  // 6. Returns attempt + the assigned questions (correctAnswer excluded)
  // ─────────────────────────────────────────────────────────────────────────

  async startAttempt(
    examId: string,
    userId: string,
    orgId?: string,
    dto?: StartAttemptDto,
    req?: any
  ) {
    // ── Load exam with its question pool ──────────────────────────────────
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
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
                // correctAnswer intentionally excluded — never sent to client
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!exam) throw new NotFoundException('Exam not found');

    // Private exam org check
    if (!exam.isPublic && orgId && exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found');
    }

    if (exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    // Max attempts check
    if (typeof exam.maxAttempts === 'number' && exam.maxAttempts > 0) {
      const completedCount = await this.prisma.examAttempt.count({
        where: { examId, userId, status: 'COMPLETED' },
      });
      if (completedCount >= exam.maxAttempts) {
        throw new BadRequestException('Maximum attempts reached for this exam');
      }
    }

    // ── Randomise and limit ───────────────────────────────────────────────
    const allExamQuestions = [...exam.questions]; // copy so we can shuffle safely
    shuffle(allExamQuestions);

    // Get the questionLimit from the exam (could be null)
    const examLimit = (exam as any).questionLimit as number | null | undefined;

    // DEFAULT: 50 questions if no limit set
    const DEFAULT_LIMIT = 50;

    // Determine the effective limit
    let effectiveLimit: number;

    if (examLimit === null || examLimit === undefined) {
      // No limit set by exam creator - use default
      effectiveLimit = DEFAULT_LIMIT;
      console.log(`🔧 No exam limit set, using default of ${DEFAULT_LIMIT}`);
    } else {
      // Exam creator set a specific limit
      effectiveLimit = examLimit;
      console.log(`🔧 Using exam limit of ${examLimit}`);
    }

    // Apply the limit, but if exam has fewer questions than the limit, use all
    let assigned: typeof allExamQuestions;

    if (allExamQuestions.length <= effectiveLimit) {
      // Exam has fewer questions than the limit - use all of them
      assigned = allExamQuestions;
      console.log(`📊 Exam has only ${allExamQuestions.length} questions, using all`);
    } else {
      // Exam has more questions than the limit - take random subset
      assigned = allExamQuestions.slice(0, effectiveLimit);
      console.log(`📊 Taking ${effectiveLimit} random questions from ${allExamQuestions.length}`);
    }

    // IDs only — stored in metadata for scoring validation later
    const assignedQuestionIds = assigned.map((eq) => eq.questionId);

    // ── Create attempt ────────────────────────────────────────────────────
    const attempt = await this.prisma.examAttempt.create({
      data: {
        examId,
        userId,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        metadata: {
          assignedQuestionIds,           // used by answers + scoring
          totalAssigned: assigned.length,
          totalInBank: allExamQuestions.length,
          questionLimit: examLimit,        // ✅ Store the ORIGINAL exam limit (could be null)
          effectiveLimit: effectiveLimit,  // ✅ Store what was actually used (50 or exam limit)
        },
      },
    });

    await this.audit.log({
      // orgId: exam.isPublic ? undefined : exam.orgId,
      orgId: exam.isPublic ? undefined : (exam.orgId || undefined),
      userId,
      action: exam.isPublic ? 'ATTEMPT_STARTED_PUBLIC' : 'ATTEMPT_STARTED',
      entityType: 'ExamAttempt',
      entityId: attempt.id,
      entityName: exam.title,
      metadata: {
        examId,
        isPublic: exam.isPublic,
        totalInBank: allExamQuestions.length,
        totalAssigned: assigned.length,
        questionLimit: examLimit,        // ✅ Store the ORIGINAL exam limit (could be null)
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    // ── Return attempt + assigned questions (no correct answers) ──────────
    return {
      attempt: {
        id: attempt.id,
        examId: attempt.examId,
        userId: attempt.userId,
        status: attempt.status,
        startedAt: attempt.startedAt,
        metadata: attempt.metadata,
      },
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        duration: exam.duration,
        passingScore: exam.passingScore,
        maxAttempts: exam.maxAttempts,
        questionLimit: examLimit,        // ✅ Store the ORIGINAL exam limit (could be null)
      },
      // Only the assigned questions, in randomised order, no correct answers
      questions: assigned.map((eq) => ({
        id: eq.id,           // ExamQuestion.id (for ordering ref)
        order: eq.order,
        points: eq.points ?? 1,
        question: {
          id: eq.question.id,
          text: eq.question.text,
          type: eq.question.type,
          options: eq.question.options,
          media: eq.question.media,
          difficulty: eq.question.difficulty,
          tags: eq.question.tags,
        },
      })),
      meta: {
        totalAssigned: assigned.length,
        totalInBank: allExamQuestions.length,
        wasRandomised: allExamQuestions.length > assigned.length,
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // getAttemptQuestions
  //
  // Used when the user refreshes mid-exam — reloads their assigned questions
  // without restarting. Reads assignedQuestionIds from attempt.metadata.
  // ─────────────────────────────────────────────────────────────────────────

  async getAttemptQuestions(attemptId: string, userId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new NotFoundException('Attempt not found');
    if (attempt.status !== 'IN_PROGRESS') throw new BadRequestException('Attempt is not in progress');

    const meta = attempt.metadata as any;
    const assignedIds: string[] = meta?.assignedQuestionIds ?? [];

    if (assignedIds.length === 0) {
      throw new BadRequestException('No questions assigned to this attempt');
    }

    // Load the assigned ExamQuestion rows in the original order
    const examQuestions = await this.prisma.examQuestion.findMany({
      where: {
        examId: attempt.examId,
        questionId: { in: assignedIds },
      },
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
            // correctAnswer excluded
          },
        },
      },
    });

    // Restore the original randomised order from metadata
    const orderMap = new Map(assignedIds.map((id, i) => [id, i]));
    examQuestions.sort((a, b) =>
      (orderMap.get(a.questionId) ?? 0) - (orderMap.get(b.questionId) ?? 0)
    );

    return {
      attemptId: attempt.id,
      examId: attempt.examId,
      questions: examQuestions.map((eq) => ({
        id: eq.id,
        order: eq.order,
        points: eq.points ?? 1,
        question: {
          id: eq.question.id,
          text: eq.question.text,
          type: eq.question.type,
          options: eq.question.options,
          media: eq.question.media,
          difficulty: eq.question.difficulty,
          tags: eq.question.tags,
        },
      })),
      meta: {
        totalAssigned: assignedIds.length,
        ...(meta ?? {}),
      },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // getAttempt / listExamAttempts — unchanged, kept for compatibility
  // ─────────────────────────────────────────────────────────────────────────

  async getAttempt(attemptId: string, userId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true, exam: true, result: true },
    });

    if (!attempt) throw new NotFoundException('Attempt not found');
    if (attempt.userId !== userId) throw new NotFoundException('Attempt not found');

    return attempt;
  }

  async listExamAttempts(examId: string, userId: string, orgId?: string, asAdmin = false) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');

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