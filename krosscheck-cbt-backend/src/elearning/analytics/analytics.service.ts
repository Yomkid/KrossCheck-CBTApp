import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AnalyticsFilterDto } from './dto/analytics.dto';

@Injectable()
export class AnalyticsService {
    constructor(private readonly prisma: PrismaService) { }

    /**
     * Get course analytics dashboard
     */
    async getCourseAnalytics(
        courseId: string,
        orgId: string,
        filter: AnalyticsFilterDto
    ) {
        // Verify course belongs to org
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                orgId,
            },
        });

        if (!course) {
            throw new BadRequestException('Course not found or access denied');
        }

        const startDate = filter.startDate ? new Date(filter.startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: last 30 days
        const endDate = filter.endDate ? new Date(filter.endDate) : new Date();

        // Get basic stats
        const [
            totalEnrollments,
            activeEnrollments,
            completedEnrollments,
            totalRevenue,
            averageProgress,
            averageRating
        ] = await Promise.all([
            this.prisma.courseEnrollment.count({
                where: { courseId }
            }),
            this.prisma.courseEnrollment.count({
                where: { courseId, status: 'ACTIVE' }
            }),
            this.prisma.courseEnrollment.count({
                where: { courseId, status: 'COMPLETED' }
            }),
            this.prisma.courseEnrollment.aggregate({
                where: { courseId },
                _sum: { pricePaid: true }
            }),
            this.prisma.courseEnrollment.aggregate({
                where: { courseId },
                _avg: { progress: true }
            }),
            this.prisma.courseReview.aggregate({
                where: { courseId },
                _avg: { rating: true }
            })
        ]);

        // Convert Decimal to number
        const revenueNumber = totalRevenue._sum.pricePaid
            ? Number(totalRevenue._sum.pricePaid)
            : 0;

        // Get enrollment trend
        const enrollmentTrend = await this.getEnrollmentTrend(
            courseId,
            startDate,
            endDate
        );

        // Get completion rate by module
        const moduleCompletion = await this.getModuleCompletionRates(courseId);

        // Get top performing lessons
        const topLessons = await this.getTopPerformingLessons(courseId);

        // Get student engagement
        const engagement = await this.getStudentEngagement(courseId);

        return {
            overview: {
                totalEnrollments,
                activeEnrollments,
                completedEnrollments,
                completionRate: totalEnrollments > 0
                    ? (completedEnrollments / totalEnrollments) * 100
                    : 0,
                totalRevenue: revenueNumber,
                averageProgress: averageProgress._avg.progress || 0,
                averageRating: averageRating._avg.rating || 0
            },
            enrollmentTrend,
            moduleCompletion,
            topLessons,
            engagement
        };
    }

    /**
     * Get instructor analytics
     */
    async getInstructorAnalytics(userId: string, orgId: string, filter: AnalyticsFilterDto) {
        // Get instructor's courses
        const instructorCourses = await this.prisma.courseInstructor.findMany({
            where: {
                userId,
                course: { orgId }
            },
            include: {
                course: {
                    include: {
                        enrollments: true,
                        reviews: true
                    }
                }
            }
        });

        const totalStudents = instructorCourses.reduce(
            (sum, ic) => sum + ic.course.enrollments.length,
            0
        );

        const totalRevenue = instructorCourses.reduce(
            (sum, ic) => sum + ic.course.enrollments.reduce(
                (s, e) => s + Number(e.pricePaid || 0),
                0
            ),
            0
        );

        const averageRating = instructorCourses.reduce(
            (sum, ic) => {
                const courseAvg = ic.course.reviews.length > 0
                    ? ic.course.reviews.reduce((s, r) => s + r.rating, 0) / ic.course.reviews.length
                    : 0;
                return sum + courseAvg;
            },
            0
        ) / (instructorCourses.length || 1);

        // Get recent activity
        const recentActivity = await this.prisma.studentActivity.findMany({
            where: {
                course: {
                    instructors: {
                        some: { userId }
                    },
                    orgId
                }
            },
            take: 20,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                },
                course: {
                    select: {
                        title: true
                    }
                }
            }
        });

        return {
            summary: {
                totalCourses: instructorCourses.length,
                totalStudents,
                totalRevenue,
                averageRating
            },
            courses: instructorCourses.map(ic => ({
                id: ic.course.id,
                title: ic.course.title,
                students: ic.course.enrollments.length,
                rating: ic.course.averageRating,
                revenue: ic.course.enrollments.reduce(
                    (sum, e) => sum + Number(e.pricePaid || 0),
                    0
                )
            })),
            recentActivity
        };
    }

    /**
     * Get student analytics
     */
    async getStudentAnalytics(userId: string, orgId: string, filter: AnalyticsFilterDto) {
        const [
            enrollments,
            totalPoints,
            achievements,
            certificates
        ] = await Promise.all([
            this.prisma.courseEnrollment.findMany({
                where: {
                    userId,
                    course: { orgId }
                },
                include: {
                    course: {
                        select: {
                            title: true,
                            thumbnail: true
                        }
                    }
                }
            }),
            this.prisma.studentPoints.aggregate({
                where: {
                    userId,
                    course: { orgId }
                },
                _sum: { points: true }
            }),
            this.prisma.studentAchievement.count({
                where: {
                    userId,
                    achievement: { orgId }
                }
            }),
            this.prisma.issuedCertificate.count({
                where: {
                    userId,
                    status: 'ACTIVE',
                    course: { orgId }
                }
            })
        ]);

        // Calculate learning streak
        const learningStreak = await this.calculateLearningStreak(userId);

        // Get learning time
        const totalLearningTime = await this.prisma.lessonView.aggregate({
            where: {
                userId,
                lesson: {
                    module: {
                        course: { orgId }
                    }
                }
            },
            _sum: { completedDuration: true }
        });

        return {
            summary: {
                coursesEnrolled: enrollments.length,
                coursesCompleted: enrollments.filter(e => e.status === 'COMPLETED').length,
                averageProgress: enrollments.length > 0
                    ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
                    : 0,
                totalPoints: totalPoints._sum.points || 0,
                achievements,
                certificates,
                learningStreak,
                totalLearningTime: Math.floor((totalLearningTime._sum.completedDuration || 0) / 60) // minutes
            },
            enrollments: enrollments.map(e => ({
                courseId: e.courseId,
                courseTitle: e.course.title,
                courseThumbnail: e.course.thumbnail,
                progress: e.progress,
                status: e.status,
                startedAt: e.startedAt,
                completedAt: e.completedAt,
                certificateEligible: e.certificateEligible
            }))
        };
    }

    /**
     * Get organization analytics
     */

    async getOrganizationAnalytics(orgId: string, filter: AnalyticsFilterDto) {
        const [
            totalCourses,
            totalStudents,
            totalRevenue,
            activeCourses,
            courseAnalytics
        ] = await Promise.all([
            this.prisma.course.count({
                where: { orgId }
            }),
            this.prisma.courseEnrollment.count({
                where: {
                    course: { orgId }
                }
            }),
            this.prisma.courseEnrollment.aggregate({
                where: {
                    course: { orgId }
                },
                _sum: { pricePaid: true }
            }),
            this.prisma.course.count({
                where: {
                    orgId,
                    status: 'PUBLISHED'
                }
            }),
            this.prisma.courseAnalytics.findMany({
                where: {
                    course: { orgId }
                },
                orderBy: { date: 'desc' },
                take: 30
            })
        ]);

        // Convert Decimal to number
        const revenueNumber = totalRevenue._sum.pricePaid
            ? Number(totalRevenue._sum.pricePaid)
            : 0;

        // Top courses
        const topCourses = await this.prisma.course.findMany({
            where: { orgId },
            orderBy: {
                totalStudents: 'desc'
            },
            take: 10,
            select: {
                id: true,
                title: true,
                totalStudents: true,
                averageRating: true,
                price: true
            }
        });

        // Revenue trend
        const revenueTrend = await this.getRevenueTrend(orgId);

        return {
            summary: {
                totalCourses,
                activeCourses,
                totalStudents,
                totalRevenue: revenueNumber,
                averageRevenuePerStudent: totalStudents > 0
                    ? revenueNumber / totalStudents
                    : 0
            },
            topCourses,
            revenueTrend,
            courseAnalytics
        };
    }

    /**
     * Track student activity
     */
    async trackActivity(
        userId: string,
        courseId: string,
        activityType: string,
        metadata?: any
    ) {
        await this.prisma.studentActivity.create({
            data: {
                userId,
                courseId,
                activityType,
                metadata
            }
        });
    }

    /**
     * Generate daily analytics
     * Run this as a cron job
     */
    async generateDailyCourseAnalytics() {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Get all active courses
        const courses = await this.prisma.course.findMany({
            where: {
                status: 'PUBLISHED'
            }
        });

        for (const course of courses) {
            // Count enrollments for yesterday
            const enrollments = await this.prisma.courseEnrollment.count({
                where: {
                    courseId: course.id,
                    startedAt: {
                        gte: yesterday,
                        lt: today
                    }
                }
            });

            // Count completions
            const completions = await this.prisma.courseEnrollment.count({
                where: {
                    courseId: course.id,
                    completedAt: {
                        gte: yesterday,
                        lt: today
                    }
                }
            });

            // Active students (accessed course yesterday)
            const activeStudents = await this.prisma.courseEnrollment.count({
                where: {
                    courseId: course.id,
                    lastAccessedAt: {
                        gte: yesterday,
                        lt: today
                    }
                }
            });

            // Average progress
            const avgProgress = await this.prisma.courseEnrollment.aggregate({
                where: { courseId: course.id },
                _avg: { progress: true }
            });

            // Average rating
            const avgRating = await this.prisma.courseReview.aggregate({
                where: { courseId: course.id },
                _avg: { rating: true }
            });

            // Revenue
            const revenue = await this.prisma.courseEnrollment.aggregate({
                where: {
                    courseId: course.id,
                    startedAt: {
                        gte: yesterday,
                        lt: today
                    }
                },
                _sum: { pricePaid: true }
            });

            // Create analytics record
            await this.prisma.courseAnalytics.upsert({
                where: {
                    courseId_date: {
                        courseId: course.id,
                        date: yesterday
                    }
                },
                create: {
                    courseId: course.id,
                    date: yesterday,
                    enrollments,
                    completions,
                    activeStudents,
                    avgProgress: avgProgress._avg.progress || 0,
                    avgRating: avgRating._avg.rating,
                    revenue: revenue._sum.pricePaid || 0
                },
                update: {
                    enrollments,
                    completions,
                    activeStudents,
                    avgProgress: avgProgress._avg.progress || 0,
                    avgRating: avgRating._avg.rating,
                    revenue: revenue._sum.pricePaid || 0
                }
            });
        }
    }

    // ============================================
    // METHODS CALLED BY CONTROLLER
    // ============================================

    async getAllCoursesAnalytics(orgId: string, filter: AnalyticsFilterDto) {
        const where: any = { orgId };

        if (filter.startDate || filter.endDate) {
            where.createdAt = {};
            if (filter.startDate) {
                where.createdAt.gte = new Date(filter.startDate);
            }
            if (filter.endDate) {
                where.createdAt.lte = new Date(filter.endDate);
            }
        }

        const courses = await this.prisma.course.findMany({
            where,
            include: {
                _count: {
                    select: {
                        enrollments: true,
                        reviews: true,
                    },
                },
                enrollments: {
                    select: {
                        progress: true,
                        status: true,
                        completedAt: true,
                    },
                },
            },
        });

        return courses.map(course => {
            const enrollments = course.enrollments;
            const totalEnrollments = enrollments.length;
            const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE').length;
            const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED').length;
            const avgProgress = enrollments.length > 0
                ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
                : 0;

            return {
                courseId: course.id,
                courseTitle: course.title,
                totalEnrollments,
                activeEnrollments,
                completedEnrollments,
                completionRate: totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0,
                averageProgress: avgProgress,
                totalReviews: course._count.reviews,
            };
        });
    }

    async getPlatformAnalytics(orgId: string, filter: AnalyticsFilterDto) {
        const where: any = { orgId };

        if (filter.startDate || filter.endDate) {
            where.createdAt = {};
            if (filter.startDate) {
                where.createdAt.gte = new Date(filter.startDate);
            }
            if (filter.endDate) {
                where.createdAt.lte = new Date(filter.endDate);
            }
        }

        const [
            totalCourses,
            totalStudents,
            totalInstructors,
            totalEnrollments,
            activeEnrollments,
            completedEnrollments,
            totalRevenue,
        ] = await Promise.all([
            this.prisma.course.count({ where: { orgId } }),
            this.prisma.courseEnrollment.count({
                where: { course: { orgId } },
            }),
            this.prisma.courseInstructor.count({
                where: { course: { orgId } },
            }),
            this.prisma.courseEnrollment.count({
                where: { course: { orgId } },
            }),
            this.prisma.courseEnrollment.count({
                where: {
                    course: { orgId },
                    status: 'ACTIVE',
                },
            }),
            this.prisma.courseEnrollment.count({
                where: {
                    course: { orgId },
                    status: 'COMPLETED',
                },
            }),
            this.prisma.courseEnrollment.aggregate({
                where: {
                    course: { orgId },
                    pricePaid: { not: null },
                },
                _sum: {
                    pricePaid: true,
                },
            }),
        ]);

        const completionRate = totalEnrollments > 0
            ? (completedEnrollments / totalEnrollments) * 100
            : 0;

        // Convert Decimal to number
        const revenueNumber = totalRevenue._sum.pricePaid
            ? Number(totalRevenue._sum.pricePaid)
            : 0;

        return {
            totalCourses,
            totalStudents,
            totalInstructors,
            totalEnrollments,
            activeEnrollments,
            completedEnrollments,
            completionRate,
            totalRevenue: revenueNumber,
            averageRevenuePerStudent: totalStudents > 0
                ? revenueNumber / totalStudents
                : 0,
        };
    }

    async getRevenueAnalytics(orgId: string, filter: AnalyticsFilterDto) {
        const where: any = {
            course: { orgId },
            pricePaid: { not: null },
        };

        if (filter.startDate || filter.endDate) {
            where.createdAt = {};
            if (filter.startDate) {
                where.createdAt.gte = new Date(filter.startDate);
            }
            if (filter.endDate) {
                where.createdAt.lte = new Date(filter.endDate);
            }
        }

        const enrollments = await this.prisma.courseEnrollment.findMany({
            where,
            select: {
                pricePaid: true,
                createdAt: true,
                course: {
                    select: {
                        title: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Group by month and convert Decimal to numbers
        const monthlyRevenue = enrollments.reduce((acc, enrollment) => {
            const month = enrollment.createdAt.toISOString().slice(0, 7); // YYYY-MM
            if (!acc[month]) {
                acc[month] = {
                    month,
                    revenue: 0,
                    transactions: 0,
                };
            }

            // Convert Decimal to number
            const amount = enrollment.pricePaid
                ? Number(enrollment.pricePaid)
                : 0;

            acc[month].revenue += amount;
            acc[month].transactions += 1;
            return acc;
        }, {} as Record<string, { month: string; revenue: number; transactions: number }>);

        // Calculate total revenue with proper number conversion
        const totalRevenue = enrollments.reduce(
            (sum, e) => sum + (e.pricePaid ? Number(e.pricePaid) : 0),
            0,
        );

        return {
            totalRevenue,
            totalTransactions: enrollments.length,
            averageTransactionValue: enrollments.length > 0
                ? totalRevenue / enrollments.length
                : 0,
            monthlyBreakdown: Object.values(monthlyRevenue),
            recentTransactions: enrollments.slice(0, 10).map(e => ({
                date: e.createdAt,
                amount: e.pricePaid ? Number(e.pricePaid) : 0,
                courseTitle: e.course.title,
            })),
        };
    }

    async getEngagementAnalytics(orgId: string, filter: AnalyticsFilterDto) {
        const where: any = { orgId };

        if (filter.startDate || filter.endDate) {
            where.createdAt = {};
            if (filter.startDate) {
                where.createdAt.gte = new Date(filter.startDate);
            }
            if (filter.endDate) {
                where.createdAt.lte = new Date(filter.endDate);
            }
        }

        const [
            courseEnrollments,
            lessonViews,
            assignmentSubmissions,
            discussionPosts,
            quizAttempts,
        ] = await Promise.all([
            this.prisma.courseEnrollment.count({
                where: { course: { orgId } },
            }),
            this.prisma.lessonView.count({
                where: { lesson: { module: { course: { orgId } } } },
            }),
            this.prisma.assignmentSubmission.count({
                where: { assignment: { module: { course: { orgId } } } },
            }),
            this.prisma.discussionThread.count({
                where: { forum: { course: { orgId } } },
            }),
            this.prisma.quizAttempt.count({
                where: { quiz: { lesson: { module: { course: { orgId } } } } },
            }),
        ]);

        const activeUsers = await this.prisma.courseEnrollment.groupBy({
            by: ['userId'],
            where: {
                course: { orgId },
                lastAccessedAt: {
                    gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                },
            },
            _count: true,
        });

        return {
            courseEnrollments,
            lessonViews,
            assignmentSubmissions,
            discussionPosts,
            quizAttempts,
            activeUsers: activeUsers.length,
            averageEngagementScore: this.calculateEngagementScore({
                courseEnrollments,
                lessonViews,
                assignmentSubmissions,
                discussionPosts,
                quizAttempts,
                activeUsers: activeUsers.length,
            }),
        };
    }

    async exportCourseAnalytics(
        courseId: string,
        orgId: string,
        filter: AnalyticsFilterDto,
        format: 'csv' | 'excel' | 'pdf',
    ) {
        const analytics = await this.getCourseAnalytics(courseId, orgId, filter);

        // Simple CSV export example
        if (format === 'csv') {
            const csvData = this.convertToCSV(analytics);
            return {
                data: csvData,
                contentType: 'text/csv',
                filename: `course-analytics-${courseId}-${new Date().toISOString().split('T')[0]}.csv`,
            };
        }

        // For other formats, you would use libraries like exceljs or pdfkit
        throw new BadRequestException(`Export format ${format} not yet implemented`);
    }

    // ============================================
    // PRIVATE HELPER METHODS
    // ============================================

    private async getEnrollmentTrend(
        courseId: string,
        startDate: Date,
        endDate: Date
    ) {
        const enrollments = await this.prisma.courseEnrollment.groupBy({
            by: ['startedAt'],
            where: {
                courseId,
                startedAt: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _count: true
        });

        return enrollments;
    }

    private async getModuleCompletionRates(courseId: string) {
        const modules = await this.prisma.courseModule.findMany({
            where: { courseId },
            include: {
                lessons: {
                    include: {
                        progress: true
                    }
                }
            }
        });

        return modules.map(module => {
            const totalLessons = module.lessons.length;
            const completedCount = module.lessons.reduce(
                (sum, lesson) => sum + lesson.progress.filter(p => p.completed).length,
                0
            );

            return {
                moduleId: module.id,
                moduleTitle: module.title,
                completionRate: totalLessons > 0
                    ? (completedCount / totalLessons) * 100
                    : 0
            };
        });
    }

    private async getTopPerformingLessons(courseId: string) {
        const lessons = await this.prisma.lesson.findMany({
            where: {
                module: { courseId }
            },
            include: {
                views: true,
                progress: {
                    where: { completed: true }
                }
            },
            orderBy: {
                views: {
                    _count: 'desc'
                }
            },
            take: 10
        });

        return lessons.map(lesson => ({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            views: lesson.views.length,
            completions: lesson.progress.length,
            avgViewDuration: lesson.views.length > 0
                ? lesson.views.reduce((sum, v) => sum + v.completedDuration, 0) / lesson.views.length
                : 0
        }));
    }

    private async getStudentEngagement(courseId: string) {
        const activities = await this.prisma.studentActivity.groupBy({
            by: ['activityType'],
            where: { courseId },
            _count: true
        });

        return activities;
    }

    private async calculateLearningStreak(userId: string): Promise<number> {
        const activities = await this.prisma.studentActivity.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true }
        });

        if (activities.length === 0) return 0;

        let streak = 1;
        let currentDate = new Date(activities[0].createdAt);
        currentDate.setHours(0, 0, 0, 0);

        for (let i = 1; i < activities.length; i++) {
            const activityDate = new Date(activities[i].createdAt);
            activityDate.setHours(0, 0, 0, 0);

            const daysDiff = Math.floor(
                (currentDate.getTime() - activityDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            if (daysDiff === 1) {
                streak++;
                currentDate = activityDate;
            } else if (daysDiff > 1) {
                break;
            }
        }

        return streak;
    }

    private async getRevenueTrend(orgId: string) {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);

        const revenue = await this.prisma.courseEnrollment.groupBy({
            by: ['startedAt'],
            where: {
                course: { orgId },
                startedAt: {
                    gte: last30Days
                }
            },
            _sum: {
                pricePaid: true
            }
        });

        return revenue;
    }

    private calculateEngagementScore(metrics: any): number {
        const weights = {
            courseEnrollments: 0.2,
            lessonViews: 0.3,
            assignmentSubmissions: 0.25,
            discussionPosts: 0.15,
            quizAttempts: 0.1,
        };

        // Normalize metrics (this is a simplified example)
        const maxValues = {
            courseEnrollments: 1000,
            lessonViews: 10000,
            assignmentSubmissions: 500,
            discussionPosts: 200,
            quizAttempts: 300,
        };

        let score = 0;
        for (const [key, weight] of Object.entries(weights)) {
            const value = metrics[key] || 0;
            const max = maxValues[key];
            const normalized = Math.min(value / max, 1); // Cap at 1
            score += normalized * weight;
        }

        return Math.round(score * 100); // Convert to percentage
    }

    private convertToCSV(data: any): string {
        if (!data || typeof data !== 'object') return '';

        const headers = Object.keys(data);
        const values = headers.map(header => {
            const value = data[header];
            if (value === null || value === undefined) return '';
            if (typeof value === 'object') return JSON.stringify(value);
            return String(value);
        });

        return headers.join(',') + '\n' + values.join(',');
    }
}