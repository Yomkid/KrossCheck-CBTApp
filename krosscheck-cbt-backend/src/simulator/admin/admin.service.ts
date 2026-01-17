// src/simulator/admin/admin.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { CreateTemplateDto } from './dto/create-template.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AdminService {
    constructor(private prisma: PrismaService) { }

    /* ==================== DASHBOARD OVERVIEW ==================== */

    async getDashboardOverview(orgId?: string) {
        const now = new Date();
        const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        // Build where clause for org filtering
        const whereClause: any = {};
        if (orgId) {
            whereClause.sector = { orgId };
        }

        // Total simulators
        const [
            totalSimulators,
            activeSimulators,
            completedSimulators,
            last30DaysSimulators,
            last7DaysSimulators
        ] = await Promise.all([
            this.prisma.simulatorSession.count({ where: whereClause }),
            this.prisma.simulatorSession.count({
                where: { ...whereClause, status: 'IN_PROGRESS' }
            }),
            this.prisma.simulatorSession.count({
                where: { ...whereClause, status: 'COMPLETED' }
            }),
            this.prisma.simulatorSession.count({
                where: {
                    ...whereClause,
                    createdAt: { gte: last30Days }
                }
            }),
            this.prisma.simulatorSession.count({
                where: {
                    ...whereClause,
                    createdAt: { gte: last7Days }
                }
            })
        ]);

        // Average completion rate
        const completionRate = totalSimulators > 0
            ? (completedSimulators / totalSimulators) * 100
            : 0;

        // Get average score
        const avgScoreResult = await this.prisma.examResult.aggregate({
            where: {
                attempt: {
                    simulatorSessions: {
                        some: whereClause
                    }
                }
            },
            _avg: {
                score: true
            }
        });

        // Total users who've used simulator
        const totalUsers = await this.prisma.simulatorSession.groupBy({
            by: ['userId'],
            where: whereClause
        });

        return {
            summary: {
                totalSimulators,
                activeSimulators,
                completedSimulators,
                completionRate: parseFloat(completionRate.toFixed(2)),
                averageScore: avgScoreResult._avg.score || 0,
                totalUsers: totalUsers.length,
                last30Days: last30DaysSimulators,
                last7Days: last7DaysSimulators
            },
            trends: {
                daily: await this.getDailyTrends(7, whereClause),
                monthly: await this.getMonthlyTrends(6, whereClause)
            }
        };
    }

    // src/simulator/admin/admin.service.ts - Fix the type errors

    private async getDailyTrends(days: number, whereClause: any) {
        const trends: Array<{ date: string; count: number }> = []; // FIX: Add type
        const now = new Date();

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);

            const count = await this.prisma.simulatorSession.count({
                where: {
                    ...whereClause,
                    createdAt: {
                        gte: date,
                        lt: nextDate
                    }
                }
            });

            trends.push({
                date: date.toISOString().split('T')[0],
                count
            });
        }

        return trends;
    }

    private async getMonthlyTrends(months: number, whereClause: any) {
        const trends: Array<{ month: string; count: number }> = []; // FIX: Add type
        const now = new Date();

        for (let i = months - 1; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const nextDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

            const count = await this.prisma.simulatorSession.count({
                where: {
                    ...whereClause,
                    createdAt: {
                        gte: date,
                        lt: nextDate
                    }
                }
            });

            trends.push({
                month: date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
                count
            });
        }

        return trends;
    }

    /* ==================== SECTOR ANALYTICS ==================== */

    async getSectorAnalytics(orgId?: string) {
        const whereClause: any = {};
        if (orgId) {
            whereClause.orgId = orgId;
        }

        const sectors = await this.prisma.sector.findMany({
            where: whereClause,
            include: {
                _count: {
                    select: {
                        simulatorSessions: true,
                        Subscription: true
                    }
                }
            }
        });

        const sectorStats = await Promise.all(
            sectors.map(async (sector) => {
                // Get completed sessions
                const completedSessions = await this.prisma.simulatorSession.count({
                    where: {
                        sectorId: sector.id,
                        status: 'COMPLETED'
                    }
                });

                // Get average score
                const avgScore = await this.prisma.examResult.aggregate({
                    where: {
                        attempt: {
                            simulatorSessions: {
                                some: {
                                    sectorId: sector.id
                                }
                            }
                        }
                    },
                    _avg: {
                        score: true
                    }
                });

                // Get pass rate (70% or above)
                const passedSessions = await this.prisma.examResult.count({
                    where: {
                        attempt: {
                            simulatorSessions: {
                                some: {
                                    sectorId: sector.id
                                }
                            }
                        },
                        score: { gte: 70 }
                    }
                });

                const passRate = completedSessions > 0
                    ? (passedSessions / completedSessions) * 100
                    : 0;

                return {
                    id: sector.id,
                    name: sector.name,
                    code: sector.code,
                    isPremium: sector.isPremium,
                    totalSessions: sector._count.simulatorSessions,
                    completedSessions,
                    subscribers: sector._count.Subscription,
                    averageScore: avgScore._avg.score || 0,
                    passRate: parseFloat(passRate.toFixed(2))
                };
            })
        );

        // Sort by total sessions
        return sectorStats.sort((a, b) => b.totalSessions - a.totalSessions);
    }

    /* ==================== USER PERFORMANCE ANALYTICS ==================== */

    async getUserPerformanceAnalytics(limit: number = 10, orgId?: string) {
        const whereClause: any = { status: 'COMPLETED' };
        if (orgId) {
            whereClause.sector = { orgId };
        }

        // Top performers
        const topPerformers = await this.prisma.simulatorSession.findMany({
            where: whereClause,
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                },
                attempt: {
                    include: {
                        result: true
                    }
                }
            },
            orderBy: {
                attempt: {
                    result: {
                        score: 'desc'
                    }
                }
            },
            take: limit
        });

        const formattedTopPerformers = topPerformers
            .filter(s => s.attempt?.result)
            .map(session => ({
                userId: session.user.id,
                name: `${session.user.firstName || ''} ${session.user.lastName || ''}`.trim() || session.user.email,
                email: session.user.email,
                score: session.attempt!.result!.score,
                totalQuestions: session.totalQuestions,
                completedAt: session.completedAt
            }));

        // Most active users
        const activeUsers = await this.prisma.simulatorSession.groupBy({
            by: ['userId'],
            where: whereClause,
            _count: {
                userId: true
            },
            orderBy: {
                _count: {
                    userId: 'desc'
                }
            },
            take: limit
        });

        const activeUsersDetails = await Promise.all(
            activeUsers.map(async (item) => {
                const user = await this.prisma.user.findUnique({
                    where: { id: item.userId },
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                });

                const avgScore = await this.prisma.examResult.aggregate({
                    where: {
                        attempt: {
                            userId: item.userId,
                            simulatorSessions: {
                                some: whereClause
                            }
                        }
                    },
                    _avg: {
                        score: true
                    }
                });

                return {
                    userId: user!.id,
                    name: `${user!.firstName || ''} ${user!.lastName || ''}`.trim() || user!.email,
                    email: user!.email,
                    sessionCount: item._count.userId,
                    averageScore: avgScore._avg.score || 0
                };
            })
        );

        return {
            topPerformers: formattedTopPerformers,
            mostActive: activeUsersDetails
        };
    }

    /* ==================== DIFFICULTY ANALYTICS ==================== */

    async getDifficultyAnalytics(orgId?: string) {
        const whereClause: any = { status: 'COMPLETED' };
        if (orgId) {
            whereClause.sector = { orgId };
        }

        const sessions = await this.prisma.simulatorSession.findMany({
            where: whereClause,
            include: {
                attempt: {
                    include: {
                        result: true
                    }
                }
            }
        });

        const difficultyStats = {
            EASY_PRACTICE: { count: 0, totalScore: 0, avgScore: 0 },
            BALANCED: { count: 0, totalScore: 0, avgScore: 0 },
            REALISTIC: { count: 0, totalScore: 0, avgScore: 0 },
            CHALLENGING: { count: 0, totalScore: 0, avgScore: 0 },
            CUSTOM: { count: 0, totalScore: 0, avgScore: 0 }
        };

        sessions.forEach(session => {
            if (session.attempt?.result) {
                const metadata = session.metadata as any;
                const mode = metadata?.difficultyMode || 'BALANCED';

                if (difficultyStats[mode]) {
                    difficultyStats[mode].count++;
                    difficultyStats[mode].totalScore += session.attempt.result.score;
                }
            }
        });

        // Calculate averages
        Object.keys(difficultyStats).forEach(mode => {
            const stat = difficultyStats[mode];
            stat.avgScore = stat.count > 0 ? stat.totalScore / stat.count : 0;
        });

        return Object.entries(difficultyStats).map(([mode, stats]) => ({
            mode,
            count: stats.count,
            averageScore: parseFloat(stats.avgScore.toFixed(2))
        }));
    }

    /* ==================== RECENT ACTIVITY ==================== */

    async getRecentActivity(limit: number = 20, orgId?: string) {
        const whereClause: any = {};
        if (orgId) {
            whereClause.sector = { orgId };
        }

        const recentSessions = await this.prisma.simulatorSession.findMany({
            where: whereClause,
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
                        name: true
                    }
                },
                attempt: {
                    include: {
                        result: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: limit
        });

        return recentSessions.map(session => ({
            id: session.id,
            userName: `${session.user.firstName || ''} ${session.user.lastName || ''}`.trim() || session.user.email,
            sectorName: session.sector.name,
            status: session.status,
            totalQuestions: session.totalQuestions,
            score: session.attempt?.result?.score,
            startedAt: session.startedAt,
            completedAt: session.completedAt
        }));
    }

    /* ==================== SUBSCRIPTION ANALYTICS ==================== */

    async getSubscriptionAnalytics(orgId?: string) {
        const whereClause: any = {};
        if (orgId) {
            whereClause.sector = { orgId };
        }

        const [
            totalSubscriptions,
            activeSubscriptions,
            expiredSubscriptions,
            revenue
        ] = await Promise.all([
            this.prisma.subscription.count({
                where: whereClause
            }),
            this.prisma.subscription.count({
                where: {
                    ...whereClause,
                    status: 'ACTIVE'
                }
            }),
            this.prisma.subscription.count({
                where: {
                    ...whereClause,
                    status: 'EXPIRED'
                }
            }),
            this.prisma.subscription.findMany({
                where: {
                    ...whereClause,
                    status: 'ACTIVE'
                },
                include: {
                    plan: true
                }
            })
        ]);

        const totalRevenue = revenue.reduce((sum, sub) => {
            return sum + parseFloat(sub.plan.price.toString());
        }, 0);

        return {
            total: totalSubscriptions,
            active: activeSubscriptions,
            expired: expiredSubscriptions,
            revenue: totalRevenue
        };
    }

    // Add to src/simulator/admin/admin.service.ts

    /* ==================== SIMULATOR TEMPLATES ==================== */

    async createTemplate(dto: CreateTemplateDto, userId: string, orgId?: string) {
        // Validate sector exists
        const sector = await this.prisma.sector.findUnique({
            where: { id: dto.sectorId }
        });

        if (!sector) {
            throw new NotFoundException('Sector not found');
        }

        // Validate exams exist and belong to sector
        const sectorExams = await this.prisma.sectorExam.findMany({
            where: {
                sectorId: dto.sectorId,
                examId: { in: dto.examIds }
            }
        });

        if (sectorExams.length !== dto.examIds.length) {
            throw new BadRequestException('Some exams do not belong to this sector');
        }

        // Validate distribution if provided
        if (dto.distribution) {
            const totalDistributed = Object.values(dto.distribution).reduce((a, b) => a + b, 0);
            if (totalDistributed !== dto.totalQuestions) {
                throw new BadRequestException('Distribution must sum to total questions');
            }
        }

        // Create template
        const template = await this.prisma.simulatorTemplate.create({
            data: {
                name: dto.name,
                description: dto.description,
                sectorId: dto.sectorId,
                examIds: dto.examIds,
                totalQuestions: dto.totalQuestions,
                duration: dto.duration,
                difficultyMode: dto.difficultyMode || 'BALANCED',
                ...(dto.distribution && { distribution: dto.distribution as any }), // Only include if exists
                ...(dto.difficultyDistribution && { difficultyDistribution: dto.difficultyDistribution as any }), // Only include if exists
                isPublic: dto.isPublic !== false,
                createdBy: userId,
                orgId: orgId || null
            },
            include: {
                sector: {
                    select: {
                        name: true,
                        code: true
                    }
                }
            }
        });

        return template;
    }

    async getTemplates(sectorId?: string, orgId?: string, isPublic?: boolean) {
        const where: any = { isActive: true };

        if (sectorId) {
            where.sectorId = sectorId;
        }

        if (orgId) {
            where.OR = [
                { orgId },
                { isPublic: true }
            ];
        } else if (isPublic !== undefined) {
            where.isPublic = isPublic;
        }

        const templates = await this.prisma.simulatorTemplate.findMany({
            where,
            include: {
                sector: {
                    select: {
                        name: true,
                        code: true
                    }
                },
                org: {
                    select: {
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return templates;
    }

    async getTemplateById(id: string) {
        const template = await this.prisma.simulatorTemplate.findUnique({
            where: { id },
            include: {
                sector: {
                    select: {
                        name: true,
                        code: true,
                        sectorExams: {
                            include: {
                                exam: {
                                    select: {
                                        id: true,
                                        title: true
                                    }
                                }
                            }
                        }
                    }
                },
                org: {
                    select: {
                        name: true
                    }
                }
            }
        });

        if (!template) {
            throw new NotFoundException('Template not found');
        }

        // Get exam details
        const exams = template.sector.sectorExams
            .filter(se => template.examIds.includes(se.exam.id))
            .map(se => se.exam);

        return {
            ...template,
            exams
        };
    }

    async updateTemplate(id: string, dto: UpdateTemplateDto, userId: string) {
        const template = await this.prisma.simulatorTemplate.findUnique({
            where: { id }
        });

        if (!template) {
            throw new NotFoundException('Template not found');
        }

        // Validate distribution if provided
        if (dto.distribution && dto.totalQuestions) {
            const totalDistributed = Object.values(dto.distribution).reduce((a, b) => a + b, 0);
            if (totalDistributed !== dto.totalQuestions) {
                throw new BadRequestException('Distribution must sum to total questions');
            }
        }

        const updated = await this.prisma.simulatorTemplate.update({
            where: { id },
            data: {
                ...dto,
                updatedAt: new Date()
            }
        });

        return updated;
    }

    async deleteTemplate(id: string) {
        const template = await this.prisma.simulatorTemplate.findUnique({
            where: { id }
        });

        if (!template) {
            throw new NotFoundException('Template not found');
        }

        // Soft delete
        await this.prisma.simulatorTemplate.update({
            where: { id },
            data: { isActive: false }
        });

        return {
            success: true,
            message: 'Template deleted successfully'
        };
    }

    async getTemplateUsageStats(templateId: string) {
        // This would require tracking template usage in simulator sessions
        // You could add a templateId field to SimulatorSession if needed

        return {
            templateId,
            timesUsed: 0, // Implement tracking
            averageScore: 0,
            completionRate: 0
        };
    }
}