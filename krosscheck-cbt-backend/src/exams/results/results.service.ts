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
            include: {
                answers: {
                    include: { question: true }
                },
                exam: {
                    include: {
                        questions: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
            },
        });

        if (!attempt || attempt.examId !== examId || attempt.exam.orgId !== orgId) {
            throw new NotFoundException('Attempt not found');
        }
        if (attempt.userId !== userId) {
            throw new BadRequestException('You do not own this attempt');
        }
        if (attempt.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Attempt not in progress');
        }

        const exam = attempt.exam;

        // Use exam questions from the included relation
        const examQuestions = exam.questions;

        // Create map: questionId -> points
        const pointsMap: Record<string, number> = {};
        examQuestions.forEach((eq) => {
            pointsMap[eq.questionId] = eq.points ?? 1;
        });

        // Use answers from attempt (they already have isCorrect field)
        const answers = attempt.answers;

        console.log('🎯 CALCULATING RESULTS:');
        console.log('Total Answers:', answers.length);
        console.log('Exam Questions:', examQuestions.length);

        let totalPoints = 0;
        let earnedPoints = 0;

        // Calculate score based on isCorrect field
        for (const answer of answers) {
            const points = pointsMap[answer.questionId] || 1;
            totalPoints += points;

            // ✅ USE THE isCorrect FIELD THAT WE IMPLEMENTED
            if (answer.isCorrect) {
                earnedPoints += points;
                console.log(`✅ Question ${answer.questionId}: CORRECT (+${points} points)`);
            } else {
                console.log(`❌ Question ${answer.questionId}: INCORRECT (0 points)`);
            }
        }

        // Handle case where no questions were answered but exam has questions
        if (totalPoints === 0 && examQuestions.length > 0) {
            // If there are exam questions but no answers, total should be sum of all possible points
            totalPoints = examQuestions.reduce((sum, eq) => sum + (eq.points ?? 1), 0);
            console.log('📊 No answers submitted, using total possible points:', totalPoints);
        }

        // Prevent division by zero
        if (totalPoints === 0) {
            totalPoints = 1;
        }

        const percentage = (earnedPoints / totalPoints) * 100;
        const passed = typeof exam.passingScore === 'number' ? percentage >= exam.passingScore : false;

        console.log('📊 FINAL SCORE CALCULATION:');
        console.log('Earned Points:', earnedPoints);
        console.log('Total Points:', totalPoints);
        console.log('Percentage:', percentage);
        console.log('Passing Score:', exam.passingScore);
        console.log('Passed:', passed);

        // Create result transactionally and update attempt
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
            metadata: {
                score: result.score,
                percentage: result.percentage,
                passed: result.passed,
                earnedPoints,
                totalPoints,
                correctAnswers: answers.filter(a => a.isCorrect).length,
                totalAnswers: answers.length
            },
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
                attempt: {
                    include: {
                        exam: {
                            include: {
                                questions: {
                                    include: {
                                        question: true
                                    }
                                }
                            }
                        },
                        answers: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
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
        const exam = await this.prisma.exam.findUnique({
            where: { id: examId },
            include: {
                questions: {
                    include: {
                        question: true
                    }
                }
            }
        });
        if (!exam || exam.orgId !== orgId) throw new NotFoundException('Exam not found');

        return this.prisma.examResult.findMany({
            where: { examId },
            include: {
                attempt: {
                    include: {
                        user: true,
                        answers: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    /** ✅ Optional: Get detailed result breakdown */
    async getResultBreakdown(orgId: string, examId: string, resultId: string) {
        const result = await this.getResult(orgId, examId, resultId);

        const answers = result.attempt.answers;
        const correctCount = answers.filter(a => a.isCorrect).length;
        const incorrectCount = answers.length - correctCount;

        // Calculate total possible points from exam questions
        const totalPossiblePoints = result.attempt.exam.questions.reduce(
            (sum: number, eq: any) => sum + (eq.points ?? 1), 0
        );

        return {
            ...result,
            breakdown: {
                totalQuestions: answers.length,
                correctAnswers: correctCount,
                incorrectAnswers: incorrectCount,
                accuracy: answers.length > 0 ? (correctCount / answers.length) * 100 : 0,
                scoreDetails: {
                    earned: result.score,
                    total: totalPossiblePoints
                }
            }
        };
    }






    /** ✅ NEW: Complete attempt for public exams */
    async completePublicAttempt(examId: string, attemptId: string, userId: string, req?: any) {
        const attempt = await this.prisma.examAttempt.findUnique({
            where: { id: attemptId },
            include: {
                answers: {
                    include: { question: true }
                },
                exam: {
                    include: {
                        questions: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
            },
        });

        if (!attempt) {
            throw new NotFoundException('Attempt not found');
        }

        // Verify attempt belongs to the user
        if (attempt.userId !== userId) {
            throw new BadRequestException('You do not own this attempt');
        }

        // Verify attempt belongs to the specified exam
        if (attempt.examId !== examId) {
            throw new BadRequestException('Attempt does not belong to this exam');
        }

        // Verify exam is public and published
        if (!attempt.exam.isPublic) {
            throw new BadRequestException('This exam is not public');
        }

        if (attempt.exam.status !== 'PUBLISHED') {
            throw new BadRequestException('Exam is not published');
        }

        if (attempt.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Attempt not in progress');
        }

        const exam = attempt.exam;
        const examQuestions = exam.questions;

        // Create map: questionId -> points
        const pointsMap: Record<string, number> = {};
        examQuestions.forEach((eq) => {
            pointsMap[eq.questionId] = eq.points ?? 1;
        });

        const answers = attempt.answers;

        console.log('🎯 CALCULATING PUBLIC RESULTS:');
        console.log('Total Answers:', answers.length);
        console.log('Exam Questions:', examQuestions.length);

        let totalPoints = 0;
        let earnedPoints = 0;

        // Calculate score based on isCorrect field
        for (const answer of answers) {
            const points = pointsMap[answer.questionId] || 1;
            totalPoints += points;

            if (answer.isCorrect) {
                earnedPoints += points;
                console.log(`✅ Question ${answer.questionId}: CORRECT (+${points} points)`);
            } else {
                console.log(`❌ Question ${answer.questionId}: INCORRECT (0 points)`);
            }
        }

        // Handle case where no questions were answered but exam has questions
        if (totalPoints === 0 && examQuestions.length > 0) {
            totalPoints = examQuestions.reduce((sum, eq) => sum + (eq.points ?? 1), 0);
            console.log('📊 No answers submitted, using total possible points:', totalPoints);
        }

        if (totalPoints === 0) {
            totalPoints = 1;
        }

        const percentage = (earnedPoints / totalPoints) * 100;
        const passed = typeof exam.passingScore === 'number' ? percentage >= exam.passingScore : false;

        console.log('📊 FINAL PUBLIC SCORE CALCULATION:');
        console.log('Earned Points:', earnedPoints);
        console.log('Total Points:', totalPoints);
        console.log('Percentage:', percentage);
        console.log('Passing Score:', exam.passingScore);
        console.log('Passed:', passed);

        // Create result transactionally and update attempt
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
            orgId: exam.orgId, // Use exam's org for audit
            userId,
            action: 'ATTEMPT_COMPLETED_PUBLIC',
            entityType: 'ExamResult',
            entityId: result.id,
            entityName: exam.title,
            metadata: {
                score: result.score,
                percentage: result.percentage,
                passed: result.passed,
                earnedPoints,
                totalPoints,
                correctAnswers: answers.filter(a => a.isCorrect).length,
                totalAnswers: answers.length,
                isPublicExam: true
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return result;
    }

    /** ✅ NEW: Get result for public exam */
    async getPublicResult(examId: string, resultId: string) {
        const res = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        exam: {
                            include: {
                                questions: {
                                    include: {
                                        question: true
                                    }
                                }
                            }
                        },
                        answers: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
            },
        });

        if (!res || res.examId !== examId) {
            throw new NotFoundException('Result not found');
        }

        // Verify the exam is public
        if (!res.attempt.exam.isPublic) {
            throw new BadRequestException('This exam is not public');
        }

        return res;
    }

    /** ✅ NEW: List results for public exam */
    async listPublicExamResults(examId: string) {
        const exam = await this.prisma.exam.findUnique({
            where: { id: examId },
            include: {
                questions: {
                    include: {
                        question: true
                    }
                }
            }
        });

        if (!exam) throw new NotFoundException('Exam not found');
        if (!exam.isPublic) throw new BadRequestException('This exam is not public');

        return this.prisma.examResult.findMany({
            where: { examId },
            include: {
                attempt: {
                    include: {
                        user: true,
                        answers: {
                            include: {
                                question: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }
}