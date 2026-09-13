import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
    ConflictException,
    Logger
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogsService } from 'src/audit-logs/audit-logs.service';
import { StartSimulatorDto } from './dto/start-simulator.dto';
import { Cron, CronExpression } from '@nestjs/schedule';
// import { SubmitAnswerDto } from './dto/submit-simulator.dto';
import { SubmitAnswerDto } from '../exams/answers/dto/submit-answer.dto';
import { FlagQuestionDto } from './dto/flag-question.dto';

@Injectable()
export class SimulatorService {
    private readonly logger = new Logger(SimulatorService.name);
    private readonly MAX_ACTIVE_SIMULATORS = 3;
    private readonly ACTIVE_SESSION_HOURS = 6;



    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,

    ) { }

    /* ---------------- SUBSCRIPTION VALIDATION ---------------- */
    // src/simulator/simulator.service.ts

    private async validateSimulatorAccess(
        userId: string,
        sectorId: string
    ): Promise<{
        hasAccess: boolean;
        reason?: string;
        subscription?: any
    }> {
        const sector = await this.prisma.sector.findUnique({
            where: { id: sectorId },
            include: {
                org: {
                    select: { id: true, name: true }
                }
            }
        });

        if (!sector) {
            throw new NotFoundException('Sector not found');
        }

        // FIX: If sector is not premium, grant immediate access
        if (!sector.isPremium) {
            return { hasAccess: true };
        }

        // Only check subscription for premium sectors
        const now = new Date();
        const activeSubscription = await this.prisma.subscription.findFirst({
            where: {
                userId,
                sectorId,
                status: 'ACTIVE',
                startDate: { lte: now },
                endDate: { gte: now },
                OR: [
                    { canceledAt: null },
                    { canceledAt: { gt: now } }
                ]
            },
            include: {
                plan: true
            }
        });

        if (!activeSubscription) {
            // Only check org membership if sector has an org
            if (sector.orgId) {
                const orgMembership = await this.prisma.membership.findFirst({
                    where: {
                        userId,
                        orgId: sector.orgId,
                        status: 'ACTIVE'
                    },
                    include: {
                        org: {
                            include: {
                                subscriptions: {
                                    where: {
                                        status: 'ACTIVE',
                                        startDate: { lte: now },
                                        endDate: { gte: now },
                                        sectorId: null
                                    }
                                }
                            }
                        }
                    }
                });

                const hasOrgSubscription = Boolean(
                    orgMembership !== null &&
                    orgMembership.org !== null &&
                    Array.isArray(orgMembership.org.subscriptions) &&
                    orgMembership.org.subscriptions.length > 0
                );

                if (hasOrgSubscription && orgMembership !== null) {
                    return {
                        hasAccess: true,
                        subscription: orgMembership.org.subscriptions[0]
                    };
                }
            }

            return {
                hasAccess: false,
                reason: 'Premium sector requires active subscription'
            };
        }

        return {
            hasAccess: true,
            subscription: activeSubscription
        };
    }

    /* ---------------- DIFFICULTY DISTRIBUTION LOGIC ---------------- */
    private getDifficultyDistribution(
        mode: string,
        customDistribution?: { easy?: number; medium?: number; hard?: number }
    ): { easy: number; medium: number; hard: number } {
        switch (mode) {
            case 'CUSTOM':
                if (!customDistribution) {
                    return { easy: 40, medium: 40, hard: 20 };
                }
                const total = (customDistribution.easy || 0) +
                    (customDistribution.medium || 0) +
                    (customDistribution.hard || 0);

                if (total !== 100) {
                    throw new BadRequestException(
                        `Custom difficulty distribution must sum to 100% (current: ${total}%)`
                    );
                }

                return {
                    easy: customDistribution.easy || 0,
                    medium: customDistribution.medium || 0,
                    hard: customDistribution.hard || 0
                };

            case 'REALISTIC':
                return { easy: 30, medium: 50, hard: 20 };

            case 'ALL_DIFFICULTIES':
                return { easy: 33.33, medium: 33.33, hard: 33.34 };

            case 'CHALLENGING':
                return { easy: 20, medium: 40, hard: 40 };

            case 'EASY_PRACTICE':
                return { easy: 70, medium: 25, hard: 5 };

            case 'BALANCED':
            default:
                return { easy: 40, medium: 40, hard: 20 };
        }
    }

    /* ---------------- GET QUESTIONS BY DIFFICULTY ---------------- */
    private async getQuestionsByDifficulty(
        examIds: string[],
        difficulty: string,
        limit: number
    ): Promise<any[]> {
        if (limit <= 0) return [];

        const questions = await this.prisma.examQuestion.findMany({
            where: {
                examId: { in: examIds },
                question: {
                    isActive: true,
                    difficulty: difficulty
                }
            },
            include: {
                question: true
            },
            take: limit * 2, // Get extra for selection
            orderBy: { createdAt: 'desc' }
        });

        // Shuffle and take only what's needed
        const shuffled = this.shuffleArray(questions);
        const selected = shuffled.slice(0, limit);

        // If not enough, try fallback difficulties
        if (selected.length < limit) {
            const remaining = limit - selected.length;
            const usedIds = selected.map(q => q.questionId);

            let fallbackDifficulties: string[] = [];

            switch (difficulty) {
                case 'EASY':
                    fallbackDifficulties = ['MEDIUM', 'HARD'];
                    break;
                case 'MEDIUM':
                    fallbackDifficulties = ['EASY', 'HARD'];
                    break;
                case 'HARD':
                    fallbackDifficulties = ['MEDIUM', 'EASY'];
                    break;
            }

            if (fallbackDifficulties.length > 0) {
                const fallbackQuestions = await this.prisma.examQuestion.findMany({
                    where: {
                        examId: { in: examIds },
                        questionId: { notIn: usedIds },
                        question: {
                            isActive: true,
                            difficulty: { in: fallbackDifficulties }
                        }
                    },
                    include: {
                        question: true
                    },
                    take: remaining
                });

                selected.push(...fallbackQuestions);
            }
        }

        return selected;
    }

    /* ---------------- SELECT QUESTIONS WITH DIFFICULTY ---------------- */
    private async selectAutoWithDifficulty(
        examIds: string[],
        totalQuestions: number,
        distribution: { easy: number; medium: number; hard: number }
    ): Promise<any[]> {
        const selectedQuestions: any[] = [];

        // Calculate NUMBER of questions per difficulty
        const easyCount = Math.floor(totalQuestions * (distribution.easy / 100));
        const mediumCount = Math.floor(totalQuestions * (distribution.medium / 100));
        const hardCount = totalQuestions - easyCount - mediumCount;

        this.logger.log(
            `Difficulty distribution: Easy=${easyCount}, Medium=${mediumCount}, Hard=${hardCount}`
        );

        // Get questions by difficulty
        const [easyQuestions, mediumQuestions, hardQuestions] = await Promise.all([
            this.getQuestionsByDifficulty(examIds, 'EASY', easyCount),
            this.getQuestionsByDifficulty(examIds, 'MEDIUM', mediumCount),
            this.getQuestionsByDifficulty(examIds, 'HARD', hardCount)
        ]);

        // Log warnings if insufficient questions
        if (easyQuestions.length < easyCount) {
            this.logger.warn(
                `Only ${easyQuestions.length} easy questions available (needed ${easyCount})`
            );
        }
        if (mediumQuestions.length < mediumCount) {
            this.logger.warn(
                `Only ${mediumQuestions.length} medium questions available (needed ${mediumCount})`
            );
        }
        if (hardQuestions.length < hardCount) {
            this.logger.warn(
                `Only ${hardQuestions.length} hard questions available (needed ${hardCount})`
            );
        }

        selectedQuestions.push(...easyQuestions, ...mediumQuestions, ...hardQuestions);

        return selectedQuestions;
    }

    /* ---------------- SELECT WITH CUSTOM EXAM DISTRIBUTION AND DIFFICULTY ---------------- */
    private async selectWithDistributionAndDifficulty(
        examIds: string[],
        examDistribution: Record<string, number>,
        difficultyDistribution: { easy: number; medium: number; hard: number }
    ): Promise<any[]> {
        const selectedQuestions: any[] = [];

        for (const [examId, questionCount] of Object.entries(examDistribution)) {
            if (!examIds.includes(examId)) {
                throw new BadRequestException(`Exam ${examId} not in selected list`);
            }

            // Calculate difficulty breakdown for this exam
            const easyCount = Math.floor(questionCount * (difficultyDistribution.easy / 100));
            const mediumCount = Math.floor(questionCount * (difficultyDistribution.medium / 100));
            const hardCount = questionCount - easyCount - mediumCount;

            // Get questions for each difficulty from this specific exam
            const [easy, medium, hard] = await Promise.all([
                this.getQuestionsByDifficulty([examId], 'EASY', easyCount),
                this.getQuestionsByDifficulty([examId], 'MEDIUM', mediumCount),
                this.getQuestionsByDifficulty([examId], 'HARD', hardCount)
            ]);

            const examQuestions = [...easy, ...medium, ...hard];

            if (examQuestions.length < questionCount) {
                throw new BadRequestException(
                    `Exam ${examId} has only ${examQuestions.length} questions matching criteria (requested ${questionCount})`
                );
            }

            selectedQuestions.push(...examQuestions);
        }

        return selectedQuestions;
    }

    /* ---------------- CALCULATE TOTAL POINTS ---------------- */
    private calculateTotalPoints(questions: any[]): number {
        return questions.reduce((total, q) => total + (q.points || 1), 0);
    }

    /* ---------------- CALCULATE DIFFICULTY BREAKDOWN ---------------- */
    private calculateDifficultyBreakdown(questions: any[]): Record<string, any> {
        const breakdown: Record<string, any> = {
            EASY: { count: 0, points: 0 },
            MEDIUM: { count: 0, points: 0 },
            HARD: { count: 0, points: 0 },
            UNKNOWN: { count: 0, points: 0 }
        };

        questions.forEach(q => {
            const difficulty = q.question?.difficulty || 'UNKNOWN';
            const points = q.points || 1;

            breakdown[difficulty].count++;
            breakdown[difficulty].points += points;
        });

        // Calculate percentages
        const totalQuestions = questions.length;
        const totalPoints = this.calculateTotalPoints(questions);

        Object.keys(breakdown).forEach(key => {
            breakdown[key].percentageByCount = Math.round(
                (breakdown[key].count / totalQuestions) * 100
            );
            breakdown[key].percentageByPoints = Math.round(
                (breakdown[key].points / totalPoints) * 100
            );
        });

        return breakdown;
    }

    /* ---------------- ENHANCED START METHOD ---------------- */
    /* ---------------- ENHANCED START METHOD ---------------- */
    async start(userId: string, dto: StartSimulatorDto, req?: any) {
        const {
            sectorId,
            examIds,
            totalQuestions,
            duration,
            difficultyMode = 'REALISTIC',
            difficultyDistribution,
            distribution
        } = dto;

        // 1. Validate access
        const accessCheck = await this.validateSimulatorAccess(userId, sectorId);
        if (!accessCheck.hasAccess) {
            throw new ForbiddenException(accessCheck.reason || 'Access denied');
        }

        // 2. Check concurrent sessions
        const activeSessions = await this.getActiveSimulatorCount(userId);

        if (activeSessions >= this.MAX_ACTIVE_SIMULATORS) {
            throw new ConflictException(
                `You already have ${this.MAX_ACTIVE_SIMULATORS} active simulator sessions. ` +
                `Continue, submit, or cancel one before starting another.`
            );
        }

        if (activeSessions >= 3) {
            throw new ConflictException('Maximum 3 active simulators allowed');
        }

        // 3. Get sector and validate
        const sector = await this.prisma.sector.findUnique({
            where: { id: sectorId },
            include: {
                sectorExams: {
                    include: {
                        exam: true
                    }
                }
            },
        });

        if (!sector) {
            throw new NotFoundException('Sector not found');
        }

        // 4. Validate exam IDs
        const sectorExamIds = sector.sectorExams.map(se => se.examId);
        const invalidExams = examIds.filter(id => !sectorExamIds.includes(id));

        if (invalidExams.length > 0) {
            throw new BadRequestException(
                `Invalid exams selected: ${invalidExams.join(', ')}`
            );
        }

        // 5. Get difficulty distribution config
        const difficultyConfig = this.getDifficultyDistribution(
            difficultyMode,
            difficultyDistribution
        );

        // 6. Select questions with difficulty
        let selectedQuestions: any[];

        if (distribution && Object.keys(distribution).length > 0) {
            // Custom exam distribution
            const totalDistributed = Object.values(distribution).reduce((a, b) => a + b, 0);

            if (totalDistributed !== totalQuestions) {
                throw new BadRequestException(
                    `Distribution sum (${totalDistributed}) must equal total questions (${totalQuestions})`
                );
            }

            selectedQuestions = await this.selectWithDistributionAndDifficulty(
                examIds,
                distribution,
                difficultyConfig
            );
        } else {
            // Auto distribution with difficulty
            selectedQuestions = await this.selectAutoWithDifficulty(
                examIds,
                totalQuestions,
                difficultyConfig
            );
        }

        // 7. Validate sufficient questions
        if (selectedQuestions.length < totalQuestions) {
            throw new BadRequestException(
                `Insufficient questions. Available: ${selectedQuestions.length}, Requested: ${totalQuestions}`
            );
        }

        // 8. Calculate metrics
        const totalPoints = this.calculateTotalPoints(selectedQuestions);
        const difficultyBreakdown = this.calculateDifficultyBreakdown(selectedQuestions);
        const simulatorDuration = duration || this.calculateAutoDuration(totalQuestions);

        // 9. Shuffle questions
        const shuffledQuestions = this.shuffleArray(selectedQuestions).slice(0, totalQuestions);

        // 10. Create simulator session
        const simulator = await this.prisma.$transaction(async (tx) => {
            const session = await tx.simulatorSession.create({
                data: {
                    userId,
                    sectorId,
                    totalQuestions,
                    duration: simulatorDuration,
                    status: 'IN_PROGRESS',
                    metadata: {
                        examIds,
                        distribution,
                        difficultyMode,
                        difficultyConfig,
                        difficultyBreakdown,
                        scoringMethod: 'ORIGINAL_EXAM_POINTS',
                        totalPossiblePoints: totalPoints,
                        subscriptionId: accessCheck.subscription?.id,
                        subscriptionType: accessCheck.subscription ?
                            (accessCheck.subscription.orgId ? 'ORGANIZATION' : 'PERSONAL') : 'FREE',
                        practiceMode: dto.practiceMode || false,
                        allowReview: dto.allowReview !== false,
                        createdAt: new Date().toISOString()
                    } as any
                },
            });

            // Create simulator questions
            await tx.simulatorQuestion.createMany({
                data: shuffledQuestions.map((q, index) => ({
                    simulatorSessionId: session.id,
                    questionId: q.questionId,
                    sourceExamId: q.examId,
                    order: index + 1,
                    points: q.points || 1
                })),
                skipDuplicates: true,
            });

            // Create system exam attempt
            const simulatorExam = await this.getOrCreateSimulatorExam(sectorId, tx);

            const attempt = await tx.examAttempt.create({
                data: {
                    examId: simulatorExam.id,
                    userId,
                    status: 'IN_PROGRESS'
                },
            });

            // Link attempt to simulator
            await tx.simulatorSession.update({
                where: { id: session.id },
                data: { examAttemptId: attempt.id },
            });

            return { session, attempt };
        });

        // 11. Audit log
        await this.audit.log({
            userId,
            action: 'SIMULATOR_STARTED',
            entityType: 'SimulatorSession',
            entityId: simulator.session.id,
            metadata: {
                sectorId,
                examIds,
                totalQuestions,
                duration: simulatorDuration,
                difficultyMode,
                practiceMode: dto.practiceMode || false,
                subscription: accessCheck.subscription?.id
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
        });

        // 12. Track usage
        if (accessCheck.subscription) {
            await this.trackSimulatorUsage(
                userId,
                sectorId,
                accessCheck.subscription.id
            );
        }

        return {
            simulatorId: simulator.session.id,
            attemptId: simulator.attempt.id,
            totalQuestions: simulator.session.totalQuestions,
            totalPossiblePoints: totalPoints,
            duration: simulator.session.duration ?? simulatorDuration,
            difficultyBreakdown,
            difficultyMode,
            practiceMode: dto.practiceMode || false,
            scoringMethod: 'Original exam points',
            expiresAt: new Date(Date.now() + ((simulator.session.duration ?? simulatorDuration) * 1000)),
            isPremium: sector.isPremium,
            instructions: this.getSimulatorInstructions(
                simulator.session.duration ?? undefined,
                difficultyMode,
                dto.practiceMode || false
            ),
            note: 'Each question uses its original point value from the exam'
        };
    }
    /* ---------------- CALCULATE DETAILED SCORE ---------------- */
    private async calculateDetailedScore(simulator: any) {
        const answers = simulator.attempt.answers;
        const questions = simulator.questions;

        let correctAnswers = 0;
        let totalPointsEarned = 0;
        let totalPossiblePoints = 0;

        const subjectBreakdown: Record<string, any> = {};
        const difficultyBreakdown: Record<string, any> = {
            EASY: { correct: 0, total: 0, pointsEarned: 0, pointsPossible: 0 },
            MEDIUM: { correct: 0, total: 0, pointsEarned: 0, pointsPossible: 0 },
            HARD: { correct: 0, total: 0, pointsEarned: 0, pointsPossible: 0 },
            UNKNOWN: { correct: 0, total: 0, pointsEarned: 0, pointsPossible: 0 }
        };

        for (const sq of questions) {
            const examId = sq.sourceExamId;
            const difficulty = sq.question.difficulty || 'UNKNOWN';
            const points = sq.points || 1;
            const answer = answers.find(a => a.questionId === sq.questionId);

            // Initialize subject breakdown
            if (!subjectBreakdown[examId]) {
                subjectBreakdown[examId] = {
                    correct: 0,
                    total: 0,
                    pointsEarned: 0,
                    pointsPossible: 0
                };
            }

            // Update totals
            subjectBreakdown[examId].total++;
            subjectBreakdown[examId].pointsPossible += points;

            difficultyBreakdown[difficulty].total++;
            difficultyBreakdown[difficulty].pointsPossible += points;

            totalPossiblePoints += points;

            // Check if correct
            if (answer?.isCorrect) {
                correctAnswers++;
                totalPointsEarned += points;

                subjectBreakdown[examId].correct++;
                subjectBreakdown[examId].pointsEarned += points;

                difficultyBreakdown[difficulty].correct++;
                difficultyBreakdown[difficulty].pointsEarned += points;
            }
        }

        // Calculate percentages
        const overallScore = totalPossiblePoints > 0
            ? (totalPointsEarned / totalPossiblePoints) * 100
            : 0;

        // Calculate subject percentages
        for (const examId in subjectBreakdown) {
            const breakdown = subjectBreakdown[examId];
            breakdown.percentage = breakdown.pointsPossible > 0
                ? (breakdown.pointsEarned / breakdown.pointsPossible) * 100
                : 0;
            breakdown.accuracyRate = breakdown.total > 0
                ? (breakdown.correct / breakdown.total) * 100
                : 0;
        }

        // Calculate difficulty percentages
        for (const diff in difficultyBreakdown) {
            const breakdown = difficultyBreakdown[diff];
            breakdown.percentage = breakdown.pointsPossible > 0
                ? (breakdown.pointsEarned / breakdown.pointsPossible) * 100
                : 0;
            breakdown.accuracyRate = breakdown.total > 0
                ? (breakdown.correct / breakdown.total) * 100
                : 0;
        }

        // Time analysis
        // Time analysis - exclude paused time
        const totalElapsed = simulator.completedAt
            ? Math.floor((simulator.completedAt.getTime() - simulator.startedAt.getTime()) / 1000)
            : 0;

        const effectiveTime = totalElapsed - (simulator.totalPausedTime || 0);

        return {
            overallScore,
            correctAnswers,
            totalQuestions: simulator.totalQuestions,
            totalPointsEarned,
            totalPossiblePoints,
            subjectBreakdown,
            difficultyBreakdown,
            timeAnalysis: {
                totalTime: effectiveTime,
                totalElapsed: totalElapsed,
                pausedTime: simulator.totalPausedTime || 0,
                averagePerQuestion: simulator.totalQuestions > 0
                    ? Math.round(effectiveTime / simulator.totalQuestions)
                    : 0
            }
        };
    }

    /* ---------------- SUBMIT WITH DETAILED RESULTS - FIXED ---------------- */
    async submit(simulatorId: string, userId: string, req?: any) {
        return await this.prisma.$transaction(async (tx) => {
            const simulator = await tx.simulatorSession.findUnique({
                where: {
                    id: simulatorId,
                    userId
                },
                include: {
                    sector: true,
                    attempt: {
                        include: {
                            answers: true,
                            exam: true
                        }
                    },
                    questions: {
                        include: {
                            question: true,
                            sourceExam: true
                        }
                    }
                },
            });

            if (!simulator) {
                throw new NotFoundException('Simulator not found');
            }

            if (simulator.status === 'COMPLETED') {
                throw new BadRequestException('Simulator already submitted');
            }

            if (!simulator.attempt || !simulator.examAttemptId) {
                throw new BadRequestException('Invalid simulator state - no attempt found');
            }

            // Calculate score
            const scoreResult = await this.calculateDetailedScore(simulator);

            // Update simulator session - removed metadata
            await tx.simulatorSession.update({
                where: { id: simulatorId },
                data: {
                    status: 'COMPLETED',
                    completedAt: new Date()
                },
            });

            // Update exam attempt
            await tx.examAttempt.update({
                where: { id: simulator.examAttemptId },
                data: {
                    status: 'COMPLETED',
                    completedAt: new Date()
                },
            });

            // Create exam result
            const passingScore = simulator.attempt.exam.passingScore || 50;
            const passed = scoreResult.overallScore >= passingScore;

            // Store detailed results in metadata if ExamResult supports it
            const resultMetadata = {
                mode: 'SIMULATOR',
                sectorId: simulator.sectorId,
                sectorName: simulator.sector.name,
                ...scoreResult,
                violations: simulator.violations,
                isPremium: simulator.sector.isPremium
            };

            await tx.examResult.upsert({
                where: { attemptId: simulator.examAttemptId },
                update: {
                    score: scoreResult.overallScore,
                    percentage: scoreResult.overallScore,
                    passed,
                    metadata: resultMetadata as any // Cast if metadata exists
                },
                create: {
                    attemptId: simulator.examAttemptId,
                    examId: simulator.attempt.examId,
                    score: scoreResult.overallScore,
                    percentage: scoreResult.overallScore,
                    passed,
                    metadata: resultMetadata as any // Cast if metadata exists
                }
            });

            // Audit log
            await this.audit.log({
                userId,
                action: 'SIMULATOR_COMPLETED',
                entityType: 'SimulatorSession',
                entityId: simulator.id,
                metadata: {
                    score: scoreResult.overallScore,
                    totalQuestions: simulator.totalQuestions,
                    timeSpent: scoreResult.timeAnalysis.totalTime,
                    passed
                }
            });

            // Generate recommendations
            const recommendations = this.generateStudyRecommendations(
                scoreResult.subjectBreakdown,
                scoreResult.difficultyBreakdown
            );

            return {
                success: true,
                score: scoreResult.overallScore,
                passed,
                totalPointsEarned: scoreResult.totalPointsEarned,
                totalPossiblePoints: scoreResult.totalPossiblePoints,
                correctAnswers: scoreResult.correctAnswers,
                totalQuestions: scoreResult.totalQuestions,
                subjectBreakdown: scoreResult.subjectBreakdown,
                difficultyBreakdown: scoreResult.difficultyBreakdown,
                timeAnalysis: scoreResult.timeAnalysis,
                recommendations,
                certificateEligible: scoreResult.overallScore >= 70,
                canRetry: !simulator.sector.isPremium ||
                    await this.canRetryPremiumSimulator(userId, simulator.sectorId)
            };
        });
    }

    /* ---------------- UTILITY METHODS ---------------- */
    private shuffleArray<T>(array: T[]): T[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    private calculateAutoDuration(totalQuestions: number): number {
        const baseDuration = Math.ceil(totalQuestions * 1.5 * 60);
        const bufferTime = 5 * 60;
        const maxDuration = 3 * 60 * 60;

        return Math.min(baseDuration + bufferTime, maxDuration);
    }

    // src/simulator/simulator.service.ts

    private async getOrCreateSimulatorExam(
        sectorId: string,
        tx?: any
    ): Promise<any> {
        const prisma = tx || this.prisma;

        // Get sector details
        const sector = await prisma.sector.findUnique({
            where: { id: sectorId },
            select: { name: true, orgId: true }
        });

        if (!sector) {
            throw new NotFoundException('Sector not found');
        }

        const examTitle = `Simulator - ${sector.name}`;

        // Determine which organization owns this simulator exam
        let targetOrgId = sector.orgId;

        // If sector has no org (public/system sectors like JAMB, WAEC, NECO)
        // Use the System Platform organization
        if (!targetOrgId) {
            const systemOrg = await prisma.organization.findFirst({
                where: {
                    slug: 'system'
                },
                select: { id: true }
            });

            if (!systemOrg) {
                throw new Error('System organization not found. Please contact administrator.');
            }

            targetOrgId = systemOrg.id;

            this.logger.log(`Using system org (${targetOrgId}) for sector: ${sector.name}`);
        } else {
            this.logger.log(`Using sector org (${targetOrgId}) for sector: ${sector.name}`);
        }

        // Look for existing simulator exam in the target organization
        let exam = await prisma.exam.findFirst({
            where: {
                title: examTitle,
                orgId: targetOrgId
            }
        });

        if (!exam) {
            // Create new simulator exam
            exam = await prisma.exam.create({
                data: {
                    title: examTitle,
                    orgId: targetOrgId,
                    description: `Auto-generated simulator exam for ${sector.name}`,
                    status: 'PUBLISHED',
                    isPublic: false,
                    createdBy: 'SYSTEM'
                }
            });

            this.logger.log(`Created simulator exam: ${exam.id} for sector: ${sector.name} in org: ${targetOrgId}`);
        } else {
            this.logger.log(`Using existing simulator exam: ${exam.id}`);
        }

        return exam;
    }

    private getSimulatorInstructions(
        duration?: number,
        difficultyMode?: string,
        practiceMode?: boolean
    ): string[] {
        const instructions = [
            'Read each question carefully before answering.',
            'You can navigate between questions using the navigation buttons.',
            'Flag questions you want to review later.',
            'Each question uses its original point value from the exam.',
            'Submit when finished - you cannot undo submission.'
        ];

        if (duration) {
            instructions.unshift(
                `Time limit: ${Math.floor(duration / 60)} minutes. Timer will auto-submit when time expires.`
            );
        }

        if (difficultyMode && difficultyMode !== 'BALANCED') {
            instructions.push(
                `Difficulty mode: ${difficultyMode}. Questions are distributed according to this mode.`
            );
        }

        if (practiceMode) {
            instructions.push(
                `Practice Mode: You will see correct answers immediately after each submission.`
            );
        }

        return instructions;
    }

    private generateStudyRecommendations(
        subjectBreakdown: Record<string, any>,
        difficultyBreakdown: Record<string, any>
    ): string[] {
        const recommendations: string[] = [];

        // Subject-based recommendations
        const weakSubjects = Object.entries(subjectBreakdown)
            .filter(([_, stats]) => stats.percentage < 50)
            .map(([examId]) => examId);

        if (weakSubjects.length > 0) {
            recommendations.push(
                `Focus on improving: ${weakSubjects.length} subject(s) scored below 50%.`
            );
        }

        // Difficulty-based recommendations
        if (difficultyBreakdown.HARD?.accuracyRate < 30) {
            recommendations.push(
                'Practice more challenging questions to improve on difficult concepts.'
            );
        }

        if (difficultyBreakdown.EASY?.accuracyRate < 80) {
            recommendations.push(
                'Review basic concepts - you\'re missing easy questions.'
            );
        }

        if (difficultyBreakdown.MEDIUM?.accuracyRate > 80 &&
            difficultyBreakdown.HARD?.accuracyRate > 60) {
            recommendations.push(
                'Excellent performance! You\'re ready for advanced challenges.'
            );
        }

        return recommendations;
    }

    private async trackSimulatorUsage(
        userId: string,
        sectorId: string,
        subscriptionId: string
    ) {
        try {
            const usageCount = await this.prisma.simulatorSession.count({
                where: {
                    userId,
                    sectorId,
                    status: 'COMPLETED',
                    createdAt: {
                        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                    }
                }
            });

            await this.prisma.auditLog.create({
                data: {
                    userId,
                    action: 'SIMULATOR_USAGE',
                    entityType: 'SimulatorSession',
                    entityId: subscriptionId,
                    metadata: {
                        sectorId,
                        usageCount,
                        period: '30_DAYS'
                    }
                }
            });
        } catch (error) {
            this.logger.error('Failed to track simulator usage:', error);
        }
    }

    private async canRetryPremiumSimulator(
        userId: string,
        sectorId: string
    ): Promise<boolean> {
        const activeSubscription = await this.prisma.subscription.findFirst({
            where: {
                userId,
                sectorId,
                status: 'ACTIVE',
                startDate: { lte: new Date() },
                endDate: { gte: new Date() }
            },
            include: { plan: true }
        });

        if (!activeSubscription) return false;

        const features = activeSubscription.plan.features as any;
        return features?.unlimitedRetries === true;
    }

    /* ---------------- ANALYTICS ---------------- */
    /* ---------------- GET ANALYTICS - FIXED ---------------- */
    async getSimulatorAnalytics(userId: string) {
        const [results, activeSubscription] = await Promise.all([
            this.prisma.examResult.findMany({
                where: {
                    attempt: { userId },
                    metadata: {
                        path: ['mode'],
                        equals: 'SIMULATOR',
                    },
                },
                include: {
                    attempt: {
                        include: {
                            exam: true
                        }
                    }
                },
                orderBy: { createdAt: 'desc' },
                take: 20
            }),
            this.prisma.subscription.findFirst({
                where: {
                    userId,
                    status: 'ACTIVE',
                    startDate: { lte: new Date() },
                    endDate: { gte: new Date() },
                    sector: {
                        isPremium: true
                    }
                },
                include: {
                    sector: true,
                    plan: true
                }
            })
        ]);

        const stats = {
            totalSimulators: results.length,
            averageScore: results.length > 0
                ? results.reduce((sum, r) => sum + r.score, 0) / results.length
                : 0,
            highestScore: results.length > 0
                ? Math.max(...results.map(r => r.score))
                : 0,
            passes: results.filter(r => r.passed).length,
            recentImprovement: this.calculateImprovementTrend(results),
            activeSubscription: activeSubscription && activeSubscription.sector ? {
                sector: activeSubscription.sector.name,
                plan: activeSubscription.plan.name,
                expires: activeSubscription.endDate
            } : null
        };

        return {
            stats,
            recentResults: results.slice(0, 5),
            subscriptionStatus: activeSubscription ? 'ACTIVE' : 'NONE'
        };
    }

    private calculateImprovementTrend(results: any[]): number {
        if (results.length < 2) return 0;

        const recent = results.slice(0, 3).map(r => r.score);
        const previous = results.slice(3, 6).map(r => r.score);

        if (previous.length === 0) return 0;

        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const previousAvg = previous.reduce((a, b) => a + b, 0) / previous.length;

        return previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;
    }

    /* ---------------- AUTO-CLEANUP EXPIRED SESSIONS ---------------- */
    @Cron(CronExpression.EVERY_HOUR)
    async cleanupExpiredSessions() {
        const expiredTime = new Date(
            Date.now() - this.ACTIVE_SESSION_HOURS * 60 * 60 * 1000
        );

        const expired = await this.prisma.simulatorSession.updateMany({
            where: {
                status: {
                    in: ['IN_PROGRESS', 'PAUSED']
                },
                startedAt: {
                    lt: expiredTime
                }
            },
            data: {
                status: 'EXPIRED'
            }
        });

        if (expired.count > 0) {
            this.logger.log(
                `Cleaned up ${expired.count} expired simulator sessions`
            );
        }
    }



    // Add these methods to your SimulatorService

    async getActiveSessions(userId: string) {
        const cutoff = new Date(
            Date.now() - this.ACTIVE_SESSION_HOURS * 60 * 60 * 1000
        );

        return this.prisma.simulatorSession.findMany({
            where: {
                userId,
                status: {
                    in: ['IN_PROGRESS', 'PAUSED']
                },
                startedAt: {
                    gte: cutoff
                }
            },
            include: {
                sector: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: {
                startedAt: 'desc'
            }
        });
    }

    async getHistory(
        userId: string,
        page: number = 1,
        limit: number = 10,
        sectorId?: string
    ) {
        const skip = (page - 1) * limit;

        const where: any = {
            userId,
            status: 'COMPLETED'
        };

        if (sectorId) {
            where.sectorId = sectorId;
        }

        const [sessions, total] = await Promise.all([
            this.prisma.simulatorSession.findMany({
                where,
                include: {
                    sector: {
                        select: { id: true, name: true }
                    },
                    attempt: {
                        include: {
                            result: true
                        }
                    }
                },
                orderBy: { completedAt: 'desc' },
                skip,
                take: limit
            }),
            this.prisma.simulatorSession.count({ where })
        ]);

        return {
            sessions,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async getSessionDetails(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                sector: true,
                attempt: {
                    include: {
                        result: true
                    }
                },
                questions: {
                    include: {
                        sourceExam: {
                            select: { id: true, title: true }
                        }
                    }
                }
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator session not found');
        }

        return session;
    }

    // Update the getQuestions method in simulator.service.ts
    async getQuestions(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                questions: {
                    include: {
                        question: true,
                        sourceExam: {
                            select: { id: true, title: true }
                        }
                    },
                    orderBy: { order: 'asc' }
                },
                attempt: {
                    include: {
                        answers: true  // Include answers to check flags
                    }
                }
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        // Calculate time remaining accounting for pauses
        const isPaused = session.status === 'PAUSED';
        let currentPauseDuration = 0;

        if (isPaused && session.pausedAt) {
            currentPauseDuration = Math.floor((Date.now() - session.pausedAt.getTime()) / 1000);
        }

        const timeElapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
        const effectiveTime = timeElapsed - session.totalPausedTime - currentPauseDuration;
        const timeRemaining = session.duration ? session.duration - effectiveTime : null;

        return {
            questions: session.questions.map(sq => {
                const answer = session.attempt?.answers.find(a => a.questionId === sq.questionId);

                const hasAnswer = answer &&
                    answer.response !== null &&
                    typeof answer.response === 'object' &&
                    Object.keys(answer.response as object).length > 0;

                return {
                    id: sq.questionId,
                    order: sq.order,
                    points: sq.points,
                    text: sq.question.text,
                    type: sq.question.type,
                    options: sq.question.options,
                    difficulty: sq.question.difficulty,
                    sourceExam: sq.sourceExam,
                    media: sq.question.media,
                    isFlagged: answer?.isFlagged || false,
                    isAnswered: hasAnswer
                };
            }),
            totalQuestions: session.totalQuestions,
            totalPoints: session.questions.reduce((sum, q) => sum + q.points, 0),
            timeRemaining,
            totalPausedTime: session.totalPausedTime + currentPauseDuration,
            isPaused,
            flaggedCount: session.attempt?.answers.filter(a => a.isFlagged).length || 0
        };
    }

    /* ---------------- SUBMIT ANSWER - FIXED ---------------- */
    async submitAnswer(simulatorId: string, userId: string, dto: SubmitAnswerDto) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Simulator is not active');
        }

        if (!session.examAttemptId) {
            throw new BadRequestException('Invalid simulator state');
        }

        // FIX: Check if question belongs to this simulator
        // The questionId from the client is the actual Question.id
        const simulatorQuestion = await this.prisma.simulatorQuestion.findFirst({
            where: {
                simulatorSessionId: simulatorId,
                questionId: dto.questionId  // This matches Question.id
            },
            include: {
                question: true
            }
        });

        if (!simulatorQuestion) {
            // Debug: Let's see what questions exist
            const allSimulatorQuestions = await this.prisma.simulatorQuestion.findMany({
                where: { simulatorSessionId: simulatorId },
                select: { questionId: true, order: true }
            });

            this.logger.error(`Question ${dto.questionId} not found in simulator ${simulatorId}`);
            this.logger.error(`Available questions:`, allSimulatorQuestions);

            throw new BadRequestException('Question not in this simulator');
        }

        // Check correctness
        const isCorrect = this.checkAnswer(
            simulatorQuestion.question,
            dto.response
        );

        // Save answer
        const answer = await this.prisma.answer.upsert({
            where: {
                attemptId_questionId: {
                    attemptId: session.examAttemptId,
                    questionId: dto.questionId
                }
            },
            update: {
                response: dto.response,
                isCorrect
            },
            create: {
                attemptId: session.examAttemptId,
                questionId: dto.questionId,
                response: dto.response,
                isCorrect
            }
        });




        // NEW: Check if practice mode is enabled
        const metadata = session.metadata as any;
        const isPracticeMode = metadata?.practiceMode === true;

        // Base response
        const response: any = {
            success: true,
            answerId: answer.id,
            isCorrect
        };

        // NEW: In practice mode, return detailed feedback
        if (isPracticeMode) {
            response.feedback = {
                correctAnswer: simulatorQuestion.question.correctAnswer,
                explanation: simulatorQuestion.question.explanation,
                difficulty: simulatorQuestion.question.difficulty,
                tags: simulatorQuestion.question.tags
            };
        }

        return response;

    }

    private checkAnswer(question: any, response: any): boolean {
        // Implement your answer checking logic
        const correctAnswer = question.correctAnswer;

        if (question.type === 'MULTIPLE_CHOICE') {
            return JSON.stringify(response.selectedOptions) === JSON.stringify(correctAnswer);
        }

        // Add other question type checks
        return false;
    }

    /* ---------------- GET RESULTS - FIXED ---------------- */
    async getResults(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                attempt: {
                    include: {
                        result: true
                    }
                }
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'COMPLETED') {
            throw new BadRequestException('Simulator not completed yet');
        }

        if (!session.attempt?.result) {
            throw new NotFoundException('Results not found');
        }

        return session.attempt.result;
    }

    async reportViolation(
        simulatorId: string,
        userId: string,
        type: string,
        details?: any
    ) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        await this.prisma.simulatorSession.update({
            where: { id: simulatorId },
            data: {
                violations: { increment: 1 }
            }
        });

        await this.audit.log({
            userId,
            action: 'SIMULATOR_VIOLATION',
            entityType: 'SimulatorSession',
            entityId: simulatorId,
            metadata: { type, details }
        });

        return { success: true, violations: session.violations + 1 };
    }

    // Add to src/simulator/simulator.service.ts

    async pauseSimulator(simulatorId: string, userId: string, reason?: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                sector: true
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Can only pause an active simulator');
        }

        if (session.pausedAt) {
            throw new BadRequestException('Simulator is already paused');
        }

        // Check if pausing is allowed based on metadata
        const metadata = session.metadata as any;
        const allowPause = metadata?.allowPause !== false; // Default to true

        if (!allowPause) {
            throw new ForbiddenException('Pausing is not allowed for this simulator');
        }

        // Check time remaining
        if (session.duration) {
            const timeElapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
            const effectiveTime = timeElapsed - session.totalPausedTime;

            if (effectiveTime >= session.duration) {
                throw new BadRequestException('Time limit already exceeded');
            }
        }

        // Update session
        const updatedSession = await this.prisma.simulatorSession.update({
            where: { id: simulatorId },
            data: {
                pausedAt: new Date(),
                status: 'PAUSED'
            }
        });

        // Log pause
        await this.audit.log({
            userId,
            action: 'SIMULATOR_PAUSED',
            entityType: 'SimulatorSession',
            entityId: simulatorId,
            metadata: { reason }
        });

        return {
            success: true,
            simulatorId,
            status: 'PAUSED',
            pausedAt: updatedSession.pausedAt,
            message: 'Simulator paused successfully. Resume when ready to continue.'
        };
    }

    async resumeSimulator(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'PAUSED') {
            throw new BadRequestException('Simulator is not paused');
        }

        if (!session.pausedAt) {
            throw new BadRequestException('Invalid pause state');
        }

        // Calculate pause duration
        const pauseDuration = Math.floor((Date.now() - session.pausedAt.getTime()) / 1000);
        const newTotalPausedTime = session.totalPausedTime + pauseDuration;

        // Check if time limit exceeded
        if (session.duration) {
            const timeElapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
            const effectiveTime = timeElapsed - newTotalPausedTime;

            if (effectiveTime >= session.duration) {
                // Auto-submit if time expired during pause
                await this.prisma.simulatorSession.update({
                    where: { id: simulatorId },
                    data: {
                        status: 'COMPLETED',
                        completedAt: new Date(),
                        pausedAt: null,
                        totalPausedTime: newTotalPausedTime
                    }
                });

                throw new BadRequestException(
                    'Time limit exceeded while paused. Simulator has been auto-submitted.'
                );
            }
        }

        // Resume session
        const updatedSession = await this.prisma.simulatorSession.update({
            where: { id: simulatorId },
            data: {
                status: 'IN_PROGRESS',
                resumedAt: new Date(),
                pausedAt: null,
                totalPausedTime: newTotalPausedTime
            }
        });

        // Log resume
        await this.audit.log({
            userId,
            action: 'SIMULATOR_RESUMED',
            entityType: 'SimulatorSession',
            entityId: simulatorId,
            metadata: {
                pauseDuration,
                totalPausedTime: newTotalPausedTime
            }
        });

        // Calculate remaining time - FIX: Correct type
        let timeRemaining: number | null = null;
        if (session.duration) {
            const timeElapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
            const effectiveTime = timeElapsed - newTotalPausedTime;
            timeRemaining = session.duration - effectiveTime;
        }

        return {
            success: true,
            simulatorId,
            status: 'IN_PROGRESS',
            resumedAt: updatedSession.resumedAt,
            pauseDuration,
            totalPausedTime: newTotalPausedTime,
            timeRemaining,
            message: 'Simulator resumed successfully'
        };
    }

    async getPauseStatus(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        const isPaused = session.status === 'PAUSED';

        let pauseDuration = 0;
        if (isPaused && session.pausedAt) {
            pauseDuration = Math.floor((Date.now() - session.pausedAt.getTime()) / 1000);
        }

        // FIX: Correct type
        let timeRemaining: number | null = null;
        if (session.duration) {
            const timeElapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
            const effectiveTime = timeElapsed - session.totalPausedTime - (isPaused ? pauseDuration : 0);
            timeRemaining = session.duration - effectiveTime;
        }

        return {
            simulatorId,
            status: session.status,
            isPaused,
            pausedAt: session.pausedAt,
            resumedAt: session.resumedAt,
            currentPauseDuration: pauseDuration,
            totalPausedTime: session.totalPausedTime,
            timeRemaining,
            canPause: session.status === 'IN_PROGRESS',
            canResume: session.status === 'PAUSED'
        };
    }


    async cancelSimulator(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Can only cancel in-progress simulators');
        }

        await this.prisma.simulatorSession.update({
            where: { id: simulatorId },
            data: { status: 'CANCELLED' }
        });

        return { success: true, message: 'Simulator cancelled' };
    }

    async checkSimulatorAvailability(userId: string, sectorId: string) {
        const accessCheck = await this.validateSimulatorAccess(userId, sectorId);

        const activeCount = await this.getActiveSimulatorCount(userId);

        const availableExams = await this.prisma.sectorExam.count({
            where: { sectorId }
        });

        let reason: string | null = null;

        if (!accessCheck.hasAccess) {
            reason = accessCheck.reason || 'You do not have access to this simulator.';
        } else if (activeCount >= this.MAX_ACTIVE_SIMULATORS) {
            reason =
                `You already have ${this.MAX_ACTIVE_SIMULATORS} active simulator sessions. ` +
                `Continue, submit, or cancel one before starting another.`;
        } else if (availableExams === 0) {
            reason = 'No exams are currently available for this simulator.';
        }

        return {
            canStart:
                accessCheck.hasAccess &&
                activeCount < this.MAX_ACTIVE_SIMULATORS &&
                availableExams > 0,

            isPremium: !!accessCheck.subscription,
            hasSubscription: !!accessCheck.subscription,
            activeSessionsCount: activeCount,
            maxActiveSessions: this.MAX_ACTIVE_SIMULATORS,
            availableExams,
            reason
        };
    }

    /* ---------------- GET SECTOR EXAMS - FIXED ---------------- */
    async getSectorExams(sectorId: string) {
        const exams = await this.prisma.sectorExam.findMany({
            where: { sectorId },
            include: {
                exam: {
                    include: {
                        questions: { // Changed from examQuestions
                            include: {
                                question: {
                                    select: {
                                        difficulty: true
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        return exams.map(se => ({
            id: se.exam.id,
            title: se.exam.title,
            description: se.exam.description,
            totalQuestions: se.exam.questions.length,
            difficultyBreakdown: this.calculateExamDifficulty(se.exam.questions)
        }));
    }

    private calculateExamDifficulty(questions: any[]) {
        const breakdown = { EASY: 0, MEDIUM: 0, HARD: 0, UNKNOWN: 0 };

        questions.forEach(q => {
            const difficulty = q.question.difficulty || 'UNKNOWN';
            breakdown[difficulty]++;
        });

        return breakdown;
    }


    getDifficultyPresets() {
        return {
            REALISTIC: { easy: 30, medium: 50, hard: 20 },
            BALANCED: { easy: 40, medium: 40, hard: 20 },
            CHALLENGING: { easy: 20, medium: 40, hard: 40 },
            EASY_PRACTICE: { easy: 70, medium: 25, hard: 5 },
            ALL_DIFFICULTIES: { easy: 33.33, medium: 33.33, hard: 33.34 }
        };
    }




    // Flag Questions
    // Add to src/simulator/simulator.service.ts

    async flagQuestion(
        simulatorId: string,
        userId: string,
        dto: FlagQuestionDto
    ) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (!session.examAttemptId) {
            throw new BadRequestException('Invalid simulator state');
        }

        // Check if question belongs to this simulator
        const simulatorQuestion = await this.prisma.simulatorQuestion.findFirst({
            where: {
                simulatorSessionId: simulatorId,
                questionId: dto.questionId
            }
        });

        if (!simulatorQuestion) {
            throw new BadRequestException('Question not in this simulator');
        }

        // Update or create answer with flag
        const answer = await this.prisma.answer.upsert({
            where: {
                attemptId_questionId: {
                    attemptId: session.examAttemptId,
                    questionId: dto.questionId
                }
            },
            update: {
                isFlagged: dto.isFlagged
            },
            create: {
                attemptId: session.examAttemptId,
                questionId: dto.questionId,
                response: {},
                isFlagged: dto.isFlagged,
                isCorrect: null
            }
        });

        return {
            success: true,
            questionId: dto.questionId,
            isFlagged: answer.isFlagged
        };
    }

    async getFlaggedQuestions(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session || !session.examAttemptId) {
            throw new NotFoundException('Simulator not found');
        }

        const flaggedAnswers = await this.prisma.answer.findMany({
            where: {
                attemptId: session.examAttemptId,
                isFlagged: true
            },
            include: {
                question: {
                    select: {
                        id: true,
                        text: true,
                        type: true
                    }
                }
            }
        });

        return {
            total: flaggedAnswers.length,
            questions: flaggedAnswers.map(a => ({
                questionId: a.questionId,
                text: a.question.text,
                type: a.question.type,
                hasAnswer: !!a.response && Object.keys(a.response).length > 0
            }))
        };
    }


    // Add to src/simulator/simulator.service.ts

    // Update the getReview method in src/simulator/simulator.service.ts

    async getReview(simulatorId: string, userId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId },
            include: {
                sector: true,
                attempt: {
                    include: {
                        answers: true,
                        result: true
                    }
                },
                questions: {
                    include: {
                        question: true,
                        sourceExam: {
                            select: { id: true, title: true }
                        }
                    },
                    orderBy: { order: 'asc' }
                }
            }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'COMPLETED') {
            throw new BadRequestException(
                'Simulator must be completed before review. Submit your answers first.'
            );
        }

        // FIX: Add null checks
        if (!session.attempt) {
            throw new NotFoundException('Exam attempt not found');
        }

        if (!session.attempt.result) {
            throw new NotFoundException('Results not found');
        }

        const result = session.attempt.result;
        const metadata = result.metadata as any;

        // Build review data for each question
        const reviewQuestions = session.questions.map(sq => {
            // FIX: Now TypeScript knows session.attempt is not null
            const answer = session.attempt!.answers.find(a => a.questionId === sq.questionId);

            // Extract user's response
            let userAnswer = null;
            if (answer?.response && typeof answer.response === 'object' && answer.response !== null) {
                const response = answer.response as any;
                userAnswer = response.selectedOptions || null;
            }

            return {
                questionId: sq.questionId,
                order: sq.order,
                text: sq.question.text,
                type: sq.question.type,
                options: sq.question.options,
                difficulty: sq.question.difficulty,
                points: sq.points,
                sourceExam: sq.sourceExam,
                media: sq.question.media,

                // Answer details
                userAnswer,
                correctAnswer: sq.question.correctAnswer,
                isCorrect: answer?.isCorrect || false,
                explanation: sq.question.explanation,
                isFlagged: answer?.isFlagged || false,

                // Additional info
                tags: sq.question.tags
            };
        });

        // Group questions by correctness for easier review
        const correctQuestions = reviewQuestions.filter(q => q.isCorrect);
        const incorrectQuestions = reviewQuestions.filter(q => !q.isCorrect);
        const flaggedQuestions = reviewQuestions.filter(q => q.isFlagged);

        return {
            simulatorId: session.id,
            status: session.status,
            completedAt: session.completedAt,

            // Score summary
            score: result.score,
            percentage: result.percentage,
            passed: result.passed,
            totalQuestions: session.totalQuestions,
            correctAnswers: correctQuestions.length,
            incorrectAnswers: incorrectQuestions.length,

            // Time info
            duration: session.duration,
            timeSpent: metadata?.timeAnalysis?.totalTime || 0,
            averageTimePerQuestion: metadata?.timeAnalysis?.averagePerQuestion || 0,

            // Breakdowns
            subjectBreakdown: metadata?.subjectBreakdown,
            difficultyBreakdown: metadata?.difficultyBreakdown,

            // All questions with answers
            questions: reviewQuestions,

            // Filtered sets for easy navigation
            summary: {
                correct: correctQuestions.length,
                incorrect: incorrectQuestions.length,
                flagged: flaggedQuestions.length,
                unanswered: reviewQuestions.filter(q => !q.userAnswer).length
            },

            // Quick access to specific question sets
            correctQuestionIds: correctQuestions.map(q => q.questionId),
            incorrectQuestionIds: incorrectQuestions.map(q => q.questionId),
            flaggedQuestionIds: flaggedQuestions.map(q => q.questionId),

            recommendations: metadata?.recommendations || []
        };
    }

    // Update togglePracticeMode in simulator.service.ts

    async togglePracticeMode(
        simulatorId: string,
        userId: string,
        practiceMode: boolean
    ) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId, userId }
        });

        if (!session) {
            throw new NotFoundException('Simulator not found');
        }

        if (session.status !== 'IN_PROGRESS') {
            throw new BadRequestException('Cannot change practice mode after completion');
        }

        // Update metadata with new practice mode setting
        const currentMetadata = (session.metadata as any) || {};
        const updatedMetadata = {
            ...currentMetadata,
            practiceMode
        };

        // Persist to database
        await this.prisma.simulatorSession.update({
            where: { id: simulatorId },
            data: {
                metadata: updatedMetadata as any
            }
        });

        return {
            success: true,
            simulatorId,
            practiceMode,
            message: practiceMode
                ? 'Practice mode enabled - You will see correct answers immediately'
                : 'Practice mode disabled - Answers will be revealed after submission'
        };
    }

    // Add to simulator.service.ts

    async verifyCertificate(simulatorId: string) {
        const session = await this.prisma.simulatorSession.findUnique({
            where: { id: simulatorId },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                sector: {
                    select: {
                        name: true,
                        org: {
                            select: {
                                name: true
                            }
                        }
                    }
                },
                attempt: {
                    include: {
                        result: true
                    }
                }
            }
        });

        if (!session || !session.attempt?.result) {
            return {
                valid: false,
                message: 'Certificate not found or invalid'
            };
        }

        if (session.attempt.result.score < 70) {
            return {
                valid: false,
                message: 'Certificate not issued - minimum score requirement not met'
            };
        }

        return {
            valid: true,
            certificateId: session.id.substring(0, 12).toUpperCase(),
            studentName: this.formatUserName(session.user),
            sector: session.sector.name,
            organization: session.sector.org?.name || 'KrossCheck Platform',
            score: session.attempt.result.score,
            completedAt: session.completedAt,
            totalQuestions: session.totalQuestions,
            message: 'Certificate is valid and authentic'
        };
    }

    private formatUserName(user: any): string {
        const parts = [user.firstName, user.lastName].filter(Boolean);
        return parts.join(' ') || user.email || 'Student';
    }


    // Add to src/simulator/simulator.service.ts

    async startFromTemplate(templateId: string, userId: string, req?: any) {
        // Get template
        const template = await this.prisma.simulatorTemplate.findUnique({
            where: { id: templateId, isActive: true }
        });

        if (!template) {
            throw new NotFoundException('Template not found or inactive');
        }

        // Build DTO from template
        const dto = {
            sectorId: template.sectorId,
            examIds: template.examIds,
            totalQuestions: template.totalQuestions,
            duration: template.duration,
            difficultyMode: template.difficultyMode,
            distribution: template.distribution as any,
            difficultyDistribution: template.difficultyDistribution as any
        };

        // Use existing start method
        return this.start(userId, dto as any, req);
    }

    private async getActiveSimulatorCount(userId: string): Promise<number> {
        const cutoff = new Date(
            Date.now() - this.ACTIVE_SESSION_HOURS * 60 * 60 * 1000
        );

        return this.prisma.simulatorSession.count({
            where: {
                userId,
                status: {
                    in: ['IN_PROGRESS', 'PAUSED']
                },
                startedAt: {
                    gte: cutoff
                }
            }
        });
    }

}