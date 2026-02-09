import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    CreateQuizDto,
    UpdateQuizDto,
    QuizFilterDto,
    QuizStatus,
    QuestionType,
} from './dto/quiz.dto';

@Injectable()
export class QuizService {
    constructor(private prisma: PrismaService) { }

    async createQuiz(data: CreateQuizDto, userId: string, orgId: string) {
        // Validate lesson or module belongs to org
        if (data.lessonId) {
            const lesson = await this.prisma.lesson.findFirst({
                where: {
                    id: data.lessonId,
                    module: {
                        course: {
                            orgId,
                        },
                    },
                },
            });

            if (!lesson) {
                throw new NotFoundException('Lesson not found');
            }
        }

        if (data.moduleId) {
            const module = await this.prisma.courseModule.findFirst({
                where: {
                    id: data.moduleId,
                    course: {
                        orgId,
                    },
                },
            });

            if (!module) {
                throw new NotFoundException('Module not found');
            }
        }

        const quiz = await this.prisma.quiz.create({
            data: {
                title: data.title,
                description: data.description,
                lessonId: data.lessonId,
                moduleId: data.moduleId,
                passingScore: data.passingScore || 70,
                timeLimit: data.timeLimit,
                maxAttempts: data.maxAttempts,
                showAnswers: data.showAnswers || false,
                shuffleQuestions: data.shuffleQuestions || false,
                status: data.status || QuizStatus.DRAFT,
            },
        });

        // Add questions if provided
        if (data.questions && data.questions.length > 0) {
            await this.addQuestions(quiz.id, data.questions, orgId);
        }

        return this.getQuiz(quiz.id, userId, orgId);
    }

    async getQuizzes(filter: QuizFilterDto, userId: string, orgId: string) {
        const where: any = {
            OR: [
                { lesson: { module: { course: { orgId } } } },
                { module: { course: { orgId } } },
            ],
        };

        if (filter.lessonId) {
            where.lessonId = filter.lessonId;
        }

        if (filter.moduleId) {
            where.moduleId = filter.moduleId;
        }

        if (filter.courseId) {
            where.OR = [
                { lesson: { module: { courseId: filter.courseId } } },
                { module: { courseId: filter.courseId } },
            ];
        }

        if (filter.status) {
            where.status = filter.status;
        }

        if (filter.published !== undefined) {
            where.status = filter.published ? QuizStatus.PUBLISHED : QuizStatus.DRAFT;
        }

        if (filter.search) {
            where.OR = [
                { title: { contains: filter.search, mode: 'insensitive' } },
                { description: { contains: filter.search, mode: 'insensitive' } },
            ];
        }

        const quizzes = await this.prisma.quiz.findMany({
            where,
            include: {
                lesson: {
                    include: {
                        module: {
                            include: {
                                course: true,
                            },
                        },
                    },
                },
                module: {
                    include: {
                        course: true,
                    },
                },
                _count: {
                    select: {
                        questions: true,
                        attempts: true,
                    },
                },
                attempts: {
                    where: { userId },
                    take: 1,
                    orderBy: {
                        submittedAt: 'desc',
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return quizzes.map(quiz => ({
            ...quiz,
            questionCount: quiz._count.questions,
            totalPoints: 0, // You would need to calculate this from questions
            userAttempts: quiz.attempts.length,
            bestScore: quiz.attempts[0]?.score || null,
        }));
    }

    async getQuiz(id: string, userId: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
            include: {
                lesson: {
                    include: {
                        module: {
                            include: {
                                course: true,
                            },
                        },
                    },
                },
                module: {
                    include: {
                        course: true,
                    },
                },
                questions: {
                    orderBy: {
                        order: 'asc',
                    },
                },
                _count: {
                    select: {
                        questions: true,
                        attempts: true,
                    },
                },
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        // Get user attempts if any
        const userAttempts = await this.prisma.quizAttempt.findMany({
            where: {
                quizId: id,
                userId,
            },
            orderBy: {
                submittedAt: 'desc',
            },
            take: 5,
        });

        // Calculate total points
        const totalPoints = quiz.questions.reduce((sum, question) => sum + question.points, 0);

        return {
            ...quiz,
            questionCount: quiz._count.questions,
            totalPoints,
            attempts: userAttempts,
            userAttempts: userAttempts.length,
            bestScore: userAttempts.length > 0
                ? Math.max(...userAttempts.map(a => a.score || 0))
                : null,
        };
    }

    async updateQuiz(id: string, data: UpdateQuizDto, userId: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        return this.prisma.quiz.update({
            where: { id },
            data: {
                title: data.title,
                description: data.description,
                passingScore: data.passingScore,
                timeLimit: data.timeLimit,
                maxAttempts: data.maxAttempts,
                showAnswers: data.showAnswers,
                shuffleQuestions: data.shuffleQuestions,
                status: data.status,
            },
            include: {
                questions: true,
                _count: {
                    select: {
                        questions: true,
                    },
                },
            },
        });
    }

    async deleteQuiz(id: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        await this.prisma.quiz.delete({
            where: { id },
        });

        return { message: 'Quiz deleted successfully' };
    }

    async startQuiz(quizId: string, userId: string) {
        const quiz = await this.prisma.quiz.findUnique({
            where: { id: quizId },
            include: {
                lesson: {
                    include: {
                        module: {
                            include: {
                                course: true,
                            },
                        },
                    },
                },
                module: {
                    include: {
                        course: true,
                    },
                },
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        // Check if quiz is published
        if (quiz.status !== QuizStatus.PUBLISHED) {
            throw new ForbiddenException('Quiz is not published');
        }

        // Check enrollment if associated with course
        if (quiz.lesson || quiz.module) {
            const courseId = quiz.lesson?.module.courseId || quiz.module?.courseId;
            if (courseId) {
                const enrollment = await this.prisma.courseEnrollment.findFirst({
                    where: {
                        userId,
                        courseId,
                        status: 'ACTIVE',
                    },
                });

                if (!enrollment) {
                    throw new ForbiddenException('You are not enrolled in this course');
                }
            }
        }

        // Check max attempts
        if (quiz.maxAttempts) {
            const attemptCount = await this.prisma.quizAttempt.count({
                where: {
                    quizId,
                    userId,
                },
            });

            if (attemptCount >= quiz.maxAttempts) {
                throw new ForbiddenException('Maximum attempts reached for this quiz');
            }
        }

        // Check for existing in-progress attempt
        const existingAttempt = await this.prisma.quizAttempt.findFirst({
            where: {
                quizId,
                userId,
                submittedAt: null,
            },
        });

        if (existingAttempt) {
            return this.getQuizAttempt(existingAttempt.id, userId);
        }

        // Get questions (shuffled if needed)
        let questions = await this.prisma.quizQuestion.findMany({
            where: { quizId },
            orderBy: quiz.shuffleQuestions
                ? { order: 'asc' } // Will shuffle in memory if needed
                : { order: 'asc' },
        });

        // Shuffle questions if enabled
        if (quiz.shuffleQuestions) {
            questions = this.shuffleArray(questions);
        }

        // Shuffle options for each question if needed
        // FIX:
        questions = questions.map(question => {
            if (question.type === QuestionType.MULTIPLE_CHOICE && question.options) {
                // Check if options is an array before shuffling
                const optionsArray = Array.isArray(question.options)
                    ? question.options
                    : typeof question.options === 'string'
                        ? JSON.parse(question.options)
                        : [];

                return {
                    ...question,
                    options: optionsArray.length > 0
                        ? this.shuffleArray(optionsArray as any[])
                        : question.options,
                };
            }
            return question;
        });

        const attempt = await this.prisma.quizAttempt.create({
            data: {
                quizId,
                userId,
                startedAt: new Date(),
            },
            include: {
                quiz: true,
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        return {
            ...attempt,
            questions,
            timeRemaining: quiz.timeLimit ? quiz.timeLimit * 60 : null, // Convert to seconds
        };
    }

    async submitQuiz(quizId: string, userId: string, answers: Record<string, any>) {
        const quiz = await this.prisma.quiz.findUnique({
            where: { id: quizId },
            include: {
                questions: true,
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        // Get the latest in-progress attempt
        const attempt = await this.prisma.quizAttempt.findFirst({
            where: {
                quizId,
                userId,
                submittedAt: null,
            },
            orderBy: {
                startedAt: 'desc',
            },
        });

        if (!attempt) {
            throw new BadRequestException('No active quiz attempt found');
        }

        // Check time limit
        if (quiz.timeLimit) {
            const timeSpent = (new Date().getTime() - attempt.startedAt.getTime()) / 1000 / 60; // in minutes
            if (timeSpent > quiz.timeLimit) {
                throw new BadRequestException('Time limit exceeded');
            }
        }

        // Calculate score
        let totalScore = 0;
        let totalPoints = 0;
        const answerRecords: any[] = [];

        for (const question of quiz.questions) {
            const userAnswer = answers[question.id];
            totalPoints += question.points;

            let isCorrect = false;
            let pointsEarned = 0;

            if (userAnswer !== undefined && userAnswer !== null) {
                isCorrect = this.checkAnswer(question, userAnswer);
                pointsEarned = isCorrect ? question.points : 0;
                totalScore += pointsEarned;
            }

            answerRecords.push({
                attemptId: attempt.id,
                questionId: question.id,
                answer: userAnswer,
                isCorrect,
                points: pointsEarned,
            });
        }

        const percentage = totalPoints > 0 ? (totalScore / totalPoints) * 100 : 0;
        const passed = percentage >= quiz.passingScore;

        // Create answers
        await this.prisma.quizAnswer.createMany({
            data: answerRecords,
        });

        // Update attempt
        const updatedAttempt = await this.prisma.quizAttempt.update({
            where: { id: attempt.id },
            data: {
                score: totalScore,
                percentage,
                passed,
                submittedAt: new Date(),
            },
            include: {
                quiz: true,
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                answers: {
                    include: {
                        question: true,
                    },
                },
            },
        });

        return updatedAttempt;
    }

    async getQuizAttempts(quizId: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id: quizId,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        return this.prisma.quizAttempt.findMany({
            where: { quizId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                answers: {
                    include: {
                        question: true,
                    },
                },
            },
            orderBy: {
                submittedAt: 'desc',
            },
        });
    }

    async getQuizAttempt(attemptId: string, userId: string) {
        const attempt = await this.prisma.quizAttempt.findUnique({
            where: { id: attemptId },
            include: {
                quiz: {
                    include: {
                        lesson: {
                            include: {
                                module: {
                                    include: {
                                        course: true,
                                    },
                                },
                            },
                        },
                        module: {
                            include: {
                                course: true,
                            },
                        },
                    },
                },
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                answers: {
                    include: {
                        question: true,
                    },
                },
            },
        });

        if (!attempt) {
            throw new NotFoundException('Quiz attempt not found');
        }

        // Check if user owns the attempt or is instructor/admin
        if (attempt.userId !== userId) {
            const courseId = attempt.quiz.lesson?.module.courseId || attempt.quiz.module?.courseId;
            if (courseId) {
                const isInstructor = await this.prisma.courseInstructor.findFirst({
                    where: {
                        courseId,
                        userId,
                    },
                });

                if (!isInstructor) {
                    throw new ForbiddenException('You do not have permission to view this attempt');
                }
            } else {
                throw new ForbiddenException('You do not have permission to view this attempt');
            }
        }

        return attempt;
    }

    async getQuizStatistics(quizId: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id: quizId,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
            include: {
                questions: true,
                attempts: {
                    where: {
                        submittedAt: { not: null },
                    },
                    include: {
                        answers: true,
                    },
                },
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        const totalAttempts = quiz.attempts.length;
        const uniqueUsers = new Set(quiz.attempts.map(a => a.userId)).size;

        // Calculate average score
        const totalScore = quiz.attempts.reduce((sum, attempt) => sum + (attempt.score || 0), 0);
        const averageScore = totalAttempts > 0 ? totalScore / totalAttempts : 0;

        // Calculate average percentage
        const totalPercentage = quiz.attempts.reduce((sum, attempt) => sum + (attempt.percentage || 0), 0);
        const averagePercentage = totalAttempts > 0 ? totalPercentage / totalAttempts : 0;

        // Calculate pass rate
        const passedAttempts = quiz.attempts.filter(a => a.passed).length;
        const passRate = totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0;

        // Calculate average time spent
        let totalTimeSpent = 0;
        let timeSpentCount = 0;

        quiz.attempts.forEach(attempt => {
            if (attempt.submittedAt && attempt.startedAt) {
                const timeSpent = (attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 1000 / 60; // in minutes
                totalTimeSpent += timeSpent;
                timeSpentCount++;
            }
        });

        const averageTimeSpent = timeSpentCount > 0 ? totalTimeSpent / timeSpentCount : 0;

        // Calculate question statistics
        const questionStatistics = quiz.questions.map(question => {
            const questionAttempts = quiz.attempts.filter(attempt =>
                attempt.answers.some(answer => answer.questionId === question.id)
            );

            const correctAnswers = questionAttempts.filter(attempt => {
                const answer = attempt.answers.find(a => a.questionId === question.id);
                return answer?.isCorrect;
            }).length;

            const accuracy = questionAttempts.length > 0
                ? (correctAnswers / questionAttempts.length) * 100
                : 0;

            // FIX - Calculate based on isCorrect instead:
            const totalPoints = questionAttempts.reduce((sum, attempt) => {
                const answer = attempt.answers.find(a => a.questionId === question.id);
                // If answer is correct, add question.points, otherwise 0
                return sum + (answer?.isCorrect ? question.points : 0);
            }, 0);

            const averagePoints = questionAttempts.length > 0
                ? totalPoints / questionAttempts.length
                : 0;

            return {
                questionId: question.id,
                question: question.question,
                type: question.type,
                correctAnswers,
                totalAttempts: questionAttempts.length,
                accuracy: Math.round(accuracy * 100) / 100,
                averagePoints: Math.round(averagePoints * 100) / 100,
            };
        });

        return {
            quizId: quiz.id,
            title: quiz.title,
            totalAttempts,
            uniqueAttempts: uniqueUsers,
            averageScore: Math.round(averageScore * 100) / 100,
            averagePercentage: Math.round(averagePercentage * 100) / 100,
            passRate: Math.round(passRate * 100) / 100,
            averageTimeSpent: Math.round(averageTimeSpent * 100) / 100,
            questionStatistics,
        };
    }

    async getQuizQuestions(quizId: string, userId: string, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id: quizId,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
            include: {
                questions: {
                    orderBy: {
                        order: 'asc',
                    },
                },
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        // Check if user can view answers
        const canViewAnswers = quiz.showAnswers || await this.canUserViewAnswers(userId, quiz);

        let questions = [...quiz.questions];

        // Remove correct answers if user cannot view them
        // In getQuizQuestions method, replace:
        if (!canViewAnswers) {
            questions = questions.map(question => {
                // Remove correctAnswer field entirely
                const { correctAnswer, ...rest } = question;
                return rest as typeof question;
            });
        }

        return questions;
    }

    async addQuestion(quizId: string, data: any, orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id: quizId,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        // Get the next order number
        const lastQuestion = await this.prisma.quizQuestion.findFirst({
            where: { quizId },
            orderBy: { order: 'desc' },
        });

        const order = lastQuestion ? lastQuestion.order + 1 : 1;

        return this.prisma.quizQuestion.create({
            data: {
                quizId,
                question: data.question,
                type: data.type,
                options: data.options,
                correctAnswer: data.correctAnswer,
                points: data.points || 1,
                order,
                explanation: data.explanation,
            },
        });
    }

    async updateQuestion(questionId: string, data: any, orgId: string) {
        const question = await this.prisma.quizQuestion.findFirst({
            where: {
                id: questionId,
                quiz: {
                    OR: [
                        { lesson: { module: { course: { orgId } } } },
                        { module: { course: { orgId } } },
                    ],
                },
            },
        });

        if (!question) {
            throw new NotFoundException('Question not found');
        }

        return this.prisma.quizQuestion.update({
            where: { id: questionId },
            data: {
                question: data.question,
                type: data.type,
                options: data.options,
                correctAnswer: data.correctAnswer,
                points: data.points,
                explanation: data.explanation,
            },
        });
    }

    async deleteQuestion(questionId: string, orgId: string) {
        const question = await this.prisma.quizQuestion.findFirst({
            where: {
                id: questionId,
                quiz: {
                    OR: [
                        { lesson: { module: { course: { orgId } } } },
                        { module: { course: { orgId } } },
                    ],
                },
            },
        });

        if (!question) {
            throw new NotFoundException('Question not found');
        }

        // Reorder remaining questions
        const remainingQuestions = await this.prisma.quizQuestion.findMany({
            where: {
                quizId: question.quizId,
                id: { not: questionId },
                order: { gt: question.order },
            },
            orderBy: { order: 'asc' },
        });

        // Update orders
        for (const remainingQuestion of remainingQuestions) {
            await this.prisma.quizQuestion.update({
                where: { id: remainingQuestion.id },
                data: { order: remainingQuestion.order - 1 },
            });
        }

        await this.prisma.quizQuestion.delete({
            where: { id: questionId },
        });

        return { message: 'Question deleted successfully' };
    }

    async updateQuestionOrder(questionId: string, newOrder: number, orgId: string) {
        const question = await this.prisma.quizQuestion.findFirst({
            where: {
                id: questionId,
                quiz: {
                    OR: [
                        { lesson: { module: { course: { orgId } } } },
                        { module: { course: { orgId } } },
                    ],
                },
            },
        });

        if (!question) {
            throw new NotFoundException('Question not found');
        }

        if (newOrder === question.order) {
            return { message: 'Order unchanged' };
        }

        const questions = await this.prisma.quizQuestion.findMany({
            where: { quizId: question.quizId },
            orderBy: { order: 'asc' },
        });

        // Remove the question from its current position
        const filteredQuestions = questions.filter(q => q.id !== questionId);

        // Insert at new position
        filteredQuestions.splice(newOrder - 1, 0, question);

        // Update all orders
        const updates = filteredQuestions.map((q, index) =>
            this.prisma.quizQuestion.update({
                where: { id: q.id },
                data: { order: index + 1 },
            })
        );

        await Promise.all(updates);

        return { message: 'Question order updated successfully' };
    }

    async getUserQuizAttempts(userId: string) {
        return this.prisma.quizAttempt.findMany({
            where: { userId },
            include: {
                quiz: {
                    include: {
                        lesson: {
                            include: {
                                module: {
                                    include: {
                                        course: true,
                                    },
                                },
                            },
                        },
                        module: {
                            include: {
                                course: true,
                            },
                        },
                    },
                },
                answers: {
                    include: {
                        question: true,
                    },
                },
            },
            orderBy: {
                submittedAt: 'desc',
            },
            take: 50,
        });
    }

    async getModuleQuizzes(moduleId: string, userId: string, orgId: string) {
        const module = await this.prisma.courseModule.findFirst({
            where: {
                id: moduleId,
                course: {
                    orgId,
                },
            },
        });

        if (!module) {
            throw new NotFoundException('Module not found');
        }

        return this.getQuizzes({ moduleId }, userId, orgId);
    }

    async getLessonQuiz(lessonId: string, userId: string, orgId: string) {
        const lesson = await this.prisma.lesson.findFirst({
            where: {
                id: lessonId,
                module: {
                    course: {
                        orgId,
                    },
                },
            },
            include: {
                progress: true,
            },
        });

        if (!lesson) {
            throw new NotFoundException('Lesson not found');
        }

        const quizzes = await this.getQuizzes({ lessonId }, userId, orgId);
        return quizzes[0] || null;
    }

    private async addQuestions(quizId: string, questions: any[], orgId: string) {
        const quiz = await this.prisma.quiz.findFirst({
            where: {
                id: quizId,
                OR: [
                    { lesson: { module: { course: { orgId } } } },
                    { module: { course: { orgId } } },
                ],
            },
        });

        if (!quiz) {
            throw new NotFoundException('Quiz not found');
        }

        const questionData = questions.map((question, index) => ({
            quizId,
            question: question.question,
            type: question.type,
            options: question.options,
            correctAnswer: question.correctAnswer,
            points: question.points || 1,
            order: index + 1,
            explanation: question.explanation,
        }));

        return this.prisma.quizQuestion.createMany({
            data: questionData,
        });
    }

    private async canUserViewAnswers(userId: string, quiz: any): Promise<boolean> {
        // Check if user is instructor
        if (quiz.lesson || quiz.module) {
            const courseId = quiz.lesson?.module.courseId || quiz.module?.courseId;
            if (courseId) {
                const isInstructor = await this.prisma.courseInstructor.findFirst({
                    where: {
                        courseId,
                        userId,
                    },
                });

                return !!isInstructor;
            }
        }
        return false;
    }

    private checkAnswer(question: any, userAnswer: any): boolean {
        switch (question.type) {
            case QuestionType.MULTIPLE_CHOICE:
                return JSON.stringify(question.correctAnswer) === JSON.stringify(userAnswer);

            case QuestionType.TRUE_FALSE:
                return question.correctAnswer === userAnswer;

            case QuestionType.SHORT_ANSWER:
            case QuestionType.ESSAY:
                // For text answers, you might want to do more sophisticated checking
                // For now, we'll return true if the answer is not empty
                return typeof userAnswer === 'string' && userAnswer.trim().length > 0;

            case QuestionType.MATCHING:
                // Assuming correctAnswer is an array of [key, value] pairs
                if (Array.isArray(question.correctAnswer) && Array.isArray(userAnswer)) {
                    return JSON.stringify(question.correctAnswer.sort()) === JSON.stringify(userAnswer.sort());
                }
                return false;

            case QuestionType.FILL_IN_BLANK:
                // Assuming correctAnswer is an array of possible correct answers
                if (Array.isArray(question.correctAnswer)) {
                    return question.correctAnswer.some(correct =>
                        correct.toLowerCase().trim() === userAnswer.toLowerCase().trim()
                    );
                }
                return question.correctAnswer?.toLowerCase().trim() === userAnswer.toLowerCase().trim();

            default:
                return false;
        }
    }

    private shuffleArray<T>(array: T[]): T[] {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }
}