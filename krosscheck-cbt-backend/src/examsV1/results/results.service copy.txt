import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class ResultsService {
    constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

    /** Finalize attempt: compute score and create ExamResult */
    async completeAttempt(orgId: string, examId: string, attemptId: string, userId: string, req?: any) {
        const attempt = await this.prisma.examAttempt.findUnique({
            where: { id: attemptId },
            include: { answers: true, exam: true },
        });
        if (!attempt || attempt.examId !== examId || attempt.exam.orgId !== orgId) throw new NotFoundException('Attempt not found');
        if (attempt.userId !== userId) throw new BadRequestException('You do not own this attempt');
        if (attempt.status !== 'IN_PROGRESS') throw new BadRequestException('Attempt not in progress');

        const exam = attempt.exam;
        // load exam questions
        const examQuestions = await this.prisma.examQuestion.findMany({
            where: { examId },
            include: { question: true },
        });

        // map questionId -> points, correctAnswer
        const qMap: Record<string, { points: number; correct: any }> = {};
        examQuestions.forEach((eq) => {
            qMap[eq.questionId] = { points: eq.points ?? 1, correct: eq.question?.correctAnswer };
        });

        // Use answers recorded for attempt
        const answers = await this.prisma.answer.findMany({ where: { attemptId } });

        // Score: for simplicity, if correctAnswer is string compare string equality or JSON.stringify arrays
        let totalPoints = 0;
        let earnedPoints = 0;

        for (const ans of answers) {
            const q = qMap[ans.questionId];
            if (!q) continue; // question not part of exam (shouldn't happen)
            totalPoints += q.points;
            // normalize compare
            const normalize = (v: any) => {
                if (Array.isArray(v)) return JSON.stringify(v);
                if (typeof v === 'object') return JSON.stringify(v);
                return String(v).trim();
            };
            const got = normalize(ans.response);
            const want = normalize(q.correct);
            if (got === want) {
                earnedPoints += q.points;
            }
        }

        // If no examQuestions (0 totalPoints) — prevent division by zero
        if (totalPoints === 0) {
            // treat as zero scored
            totalPoints = 1;
        }

        const percentage = (earnedPoints / totalPoints) * 100;
        const passed = typeof exam.passingScore === 'number' ? percentage >= exam.passingScore : false;

        // create result transactionally and update attempt
        const result = await this.prisma.$transaction(async (tx) => {
            const created = await tx.examResult.create({
                data: {
                    attemptId,
                    examId,
                    score: earnedPoints,
                    percentage,
                    passed,
                },
            });

            await tx.examAttempt.update({
                where: { id: attemptId },
                data: {
                    status: 'COMPLETED',
                    completedAt: new Date(),
                },
            });

            return created;
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'ATTEMPT_COMPLETED',
            entityType: 'ExamResult',
            entityId: result.id,
            entityName: exam.title,
            metadata: { score: result.score, percentage: result.percentage, passed: result.passed },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return result;
    }

    async getResult(orgId: string, examId: string, resultId: string) {
        const res = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: { include: { exam: true } }
            },
        });

        if (!res || res.examId !== examId) {
            throw new NotFoundException('Result not found');
        }

        if (res.attempt && res.attempt.exam.orgId !== orgId) {
            throw new NotFoundException('Result not found');
        }

        return res;
    }


    async listExamResults(orgId: string, examId: string) {
        const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
        if (!exam || exam.orgId !== orgId) throw new NotFoundException('Exam not found');

        return this.prisma.examResult.findMany({
            where: { examId },
            include: { attempt: { include: { user: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
}
