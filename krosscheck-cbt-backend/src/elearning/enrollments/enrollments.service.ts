import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
    CreateEnrollmentDto,
    UpdateEnrollmentDto,
    EnrollmentFilterDto,
    EnrollmentStatus,
    EnrollmentSource,
    BulkEnrollmentDto,
    TransferEnrollmentDto,
} from './dto/enrollment.dto';

@Injectable()
export class EnrollmentService {
    constructor(private prisma: PrismaService) { }

    async createEnrollment(data: CreateEnrollmentDto, userId: string, orgId: string) {
        // Check if course exists and belongs to org
        const course = await this.prisma.course.findFirst({
            where: {
                id: data.courseId,
                orgId,
            },
        });

        if (!course) {
            throw new NotFoundException('Course not found');
        }

        // Check if user is already enrolled
        const existingEnrollment = await this.prisma.courseEnrollment.findUnique({
            where: {
                courseId_userId: {
                    courseId: data.courseId,
                    userId,
                },
            },
        });

        if (existingEnrollment) {
            if (existingEnrollment.status === EnrollmentStatus.CANCELLED) {
                // Reactivate cancelled enrollment
                return this.prisma.courseEnrollment.update({
                    where: { id: existingEnrollment.id },
                    data: {
                        status: EnrollmentStatus.ACTIVE,
                        startedAt: new Date(),
                        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
                        pricePaid: data.pricePaid,
                        paymentId: data.paymentId,
                        couponId: data.couponId,
                        source: data.source,
                    },
                    include: this.getEnrollmentInclude(),
                });
            }
            throw new BadRequestException('You are already enrolled in this course');
        }

        // Check course enrollment limit
        if (course.enrollmentLimit && course.currentEnrollments >= course.enrollmentLimit) {
            throw new BadRequestException('Course enrollment limit reached');
        }

        // Validate coupon if provided
        if (data.couponId) {
            const coupon = await this.prisma.coupon.findFirst({
                where: {
                    id: data.couponId,
                    orgId,
                    isActive: true,
                    validFrom: { lte: new Date() },
                    OR: [
                        { validUntil: null },
                        { validUntil: { gte: new Date() } },
                    ],
                },
            });

            if (!coupon) {
                throw new BadRequestException('Invalid or expired coupon');
            }

            // Check max uses
            if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
                throw new BadRequestException('Coupon usage limit reached');
            }

            // Check if coupon applies to this course
            if (coupon.courseIds && coupon.courseIds.length > 0) {
                if (!coupon.courseIds.includes(data.courseId)) {
                    throw new BadRequestException('Coupon not valid for this course');
                }
            }

            // Increment coupon usage
            await this.prisma.coupon.update({
                where: { id: data.couponId },
                data: {
                    usedCount: { increment: 1 },
                },
            });

            await this.prisma.couponUsage.create({
                data: {
                    couponId: data.couponId,
                    userId,
                    courseId: data.courseId,
                    discount: coupon.discountValue,
                },
            });
        }

        // Create enrollment
        const enrollment = await this.prisma.courseEnrollment.create({
            data: {
                courseId: data.courseId,
                userId,
                status: EnrollmentStatus.ACTIVE,
                startedAt: new Date(),
                expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
                pricePaid: data.pricePaid,
                paymentId: data.paymentId,
                couponId: data.couponId,
                source: data.source || EnrollmentSource.DIRECT,
            },
            include: this.getEnrollmentInclude(),
        });

        // Update course enrollment count
        await this.prisma.course.update({
            where: { id: data.courseId },
            data: {
                currentEnrollments: { increment: 1 },
            },
        });

        return this.enrichEnrollmentWithStats(enrollment);
    }

    async getEnrollments(filter: EnrollmentFilterDto, orgId: string) {
        const where: any = {
            course: {
                orgId,
            },
        };

        if (filter.courseId) {
            where.courseId = filter.courseId;
        }

        if (filter.userId) {
            where.userId = filter.userId;
        }

        if (filter.status) {
            where.status = filter.status;
        }

        if (filter.hasCertificate !== undefined) {
            where.certificateIssued = filter.hasCertificate;
        }

        if (filter.enrolledAfter) {
            where.startedAt = {
                ...where.startedAt,
                gte: new Date(filter.enrolledAfter),
            };
        }

        if (filter.enrolledBefore) {
            where.startedAt = {
                ...where.startedAt,
                lte: new Date(filter.enrolledBefore),
            };
        }

        if (filter.completedAfter) {
            where.completedAt = {
                ...where.completedAt,
                gte: new Date(filter.completedAfter),
            };
        }

        if (filter.completedBefore) {
            where.completedAt = {
                ...where.completedAt,
                lte: new Date(filter.completedBefore),
            };
        }

        if (filter.search) {
            where.OR = [
                {
                    course: {
                        title: { contains: filter.search, mode: 'insensitive' },
                    },
                },
                {
                    user: {
                        OR: [
                            { email: { contains: filter.search, mode: 'insensitive' } },
                            { firstName: { contains: filter.search, mode: 'insensitive' } },
                            { lastName: { contains: filter.search, mode: 'insensitive' } },
                        ],
                    },
                },
            ];
        }

        const enrollments = await this.prisma.courseEnrollment.findMany({
            where,
            include: this.getEnrollmentInclude(),
            orderBy: {
                createdAt: 'desc',
            },
        });

        return Promise.all(
            enrollments.map(enrollment => this.enrichEnrollmentWithStats(enrollment))
        );
    }

    async getEnrollmentById(id: string, userId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: { id },
            include: this.getEnrollmentInclude(),
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        // Check if user owns the enrollment or is instructor/admin
        if (enrollment.userId !== userId) {
            const isInstructor = await this.prisma.courseInstructor.findFirst({
                where: {
                    courseId: enrollment.courseId,
                    userId,
                },
            });

            if (!isInstructor) {
                const isAdmin = await this.isUserAdmin(userId, enrollment.course.orgId);
                if (!isAdmin) {
                    throw new ForbiddenException('You do not have permission to view this enrollment');
                }
            }
        }

        return this.enrichEnrollmentWithStats(enrollment);
    }

    async updateEnrollment(id: string, data: UpdateEnrollmentDto, orgId: string) {
        const enrollment = await this.prisma.courseEnrollment.findFirst({
            where: {
                id,
                course: {
                    orgId,
                },
            },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        const updateData: any = {};

        if (data.status) {
            updateData.status = data.status;

            if (data.status === EnrollmentStatus.COMPLETED && !enrollment.completedAt) {
                updateData.completedAt = new Date();
                updateData.certificateEligible = true;
            }

            if (data.status === EnrollmentStatus.CANCELLED) {
                updateData.certificateEligible = false;
                updateData.certificateIssued = false;
            }
        }

        if (data.progress !== undefined) {
            updateData.progress = data.progress;

            // Auto-complete if progress is 100%
            if (data.progress >= 100 && enrollment.status !== EnrollmentStatus.COMPLETED) {
                updateData.status = EnrollmentStatus.COMPLETED;
                updateData.completedAt = new Date();
                updateData.certificateEligible = true;
            }
        }

        if (data.certificateEligible !== undefined) {
            updateData.certificateEligible = data.certificateEligible;
        }

        if (data.certificateIssued !== undefined) {
            updateData.certificateIssued = data.certificateIssued;
        }

        if (data.completedAt) {
            updateData.completedAt = new Date(data.completedAt);
        }

        if (data.expiresAt) {
            updateData.expiresAt = new Date(data.expiresAt);
        }

        const updatedEnrollment = await this.prisma.courseEnrollment.update({
            where: { id },
            data: updateData,
            include: this.getEnrollmentInclude(),
        });

        return this.enrichEnrollmentWithStats(updatedEnrollment);
    }

    async cancelEnrollment(id: string, userId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: { id },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        // Check if user owns the enrollment or is instructor/admin
        if (enrollment.userId !== userId) {
            const isInstructor = await this.prisma.courseInstructor.findFirst({
                where: {
                    courseId: enrollment.courseId,
                    userId,
                },
            });

            if (!isInstructor) {
                const course = await this.prisma.course.findUnique({
                    where: { id: enrollment.courseId },
                });

                const isAdmin = await this.isUserAdmin(userId, course?.orgId || '');
                if (!isAdmin) {
                    throw new ForbiddenException('You do not have permission to cancel this enrollment');
                }
            }
        }

        // Check if enrollment can be cancelled
        if (enrollment.status === EnrollmentStatus.CANCELLED) {
            throw new BadRequestException('Enrollment is already cancelled');
        }

        if (enrollment.status === EnrollmentStatus.COMPLETED) {
            throw new BadRequestException('Cannot cancel a completed enrollment');
        }

        const cancelledEnrollment = await this.prisma.courseEnrollment.update({
            where: { id },
            data: {
                status: EnrollmentStatus.CANCELLED,
                certificateEligible: false,
                certificateIssued: false,
            },
            include: this.getEnrollmentInclude(),
        });

        // Update course enrollment count
        await this.prisma.course.update({
            where: { id: enrollment.courseId },
            data: {
                currentEnrollments: { decrement: 1 },
            },
        });

        return this.enrichEnrollmentWithStats(cancelledEnrollment);
    }

    async getCourseEnrollments(courseId: string, filter: EnrollmentFilterDto, orgId: string) {
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                orgId,
            },
        });

        if (!course) {
            throw new NotFoundException('Course not found');
        }

        return this.getEnrollments({
            ...filter,
            courseId,
        }, orgId);
    }

    async getUserEnrollments(userId: string, filter: EnrollmentFilterDto, orgId: string) {
        return this.getEnrollments({
            ...filter,
            userId,
        }, orgId);
    }

    async getCourseEnrollmentStats(courseId: string, orgId: string) {
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                orgId,
            },
        });

        if (!course) {
            throw new NotFoundException('Course not found');
        }

        // Get enrollments separately
        const enrollments = await this.prisma.courseEnrollment.findMany({
            where: { courseId },
        });

        // Get counts separately
        const totalEnrollments = await this.prisma.courseEnrollment.count({
            where: { courseId }
        });

        const activeEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE).length;
        const completedEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length;

        const completionRate = totalEnrollments > 0
            ? (completedEnrollments / totalEnrollments) * 100
            : 0;

        const averageProgress = enrollments.length > 0
            ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
            : 0;

        // Calculate revenue
        const revenue = enrollments.reduce((sum, e) =>
            sum + (e.pricePaid ? Number(e.pricePaid) : 0), 0
        );

        return {
            courseId,
            title: course.title,
            totalEnrollments,
            activeEnrollments,
            completedEnrollments,
            completionRate: Math.round(completionRate * 100) / 100,
            averageProgress: Math.round(averageProgress * 100) / 100,
            revenue: Math.round(revenue * 100) / 100,
        };
    }

    async bulkEnroll(data: BulkEnrollmentDto, orgId: string) {
        const course = await this.prisma.course.findFirst({
            where: {
                id: data.courseId,
                orgId,
            },
        });

        if (!course) {
            throw new NotFoundException('Course not found');
        }

        // Check enrollment limit
        if (course.enrollmentLimit &&
            (course.currentEnrollments + data.userIds.length) > course.enrollmentLimit) {
            throw new BadRequestException('Bulk enrollment would exceed course limit');
        }

        const results: any[] = []; // Or proper typed array
        const errors: Array<{ userId: string; error: string }> = [];

        for (const userId of data.userIds) {
            try {
                // Check if user exists
                const user = await this.prisma.user.findUnique({
                    where: { id: userId },
                });

                if (!user) {
                    errors.push({ userId, error: 'User not found' });
                    continue;
                }

                // Check if already enrolled
                const existing = await this.prisma.courseEnrollment.findUnique({
                    where: {
                        courseId_userId: {
                            courseId: data.courseId,
                            userId,
                        },
                    },
                });

                if (existing) {
                    if (existing.status === EnrollmentStatus.CANCELLED) {
                        // Reactivate
                        const enrollment = await this.prisma.courseEnrollment.update({
                            where: { id: existing.id },
                            data: {
                                status: EnrollmentStatus.ACTIVE,
                                startedAt: new Date(),
                                source: data.source,
                                pricePaid: data.pricePaid,
                            },
                        });
                        results.push(enrollment);
                    } else {
                        errors.push({ userId, error: 'Already enrolled' });
                    }
                    continue;
                }

                // Create enrollment
                const enrollment = await this.prisma.courseEnrollment.create({
                    data: {
                        courseId: data.courseId,
                        userId,
                        status: EnrollmentStatus.ACTIVE,
                        startedAt: new Date(),
                        source: data.source || EnrollmentSource.DIRECT,
                        pricePaid: data.pricePaid,
                    },
                });

                results.push(enrollment);
            } catch (error) {
                errors.push({ userId, error: error.message });
            }
        }

        // Update course enrollment count
        if (results.length > 0) {
            await this.prisma.course.update({
                where: { id: data.courseId },
                data: {
                    currentEnrollments: { increment: results.length },
                },
            });
        }

        return {
            success: results.length,
            failed: errors.length,
            results,
            errors,
        };
    }

    async transferEnrollment(id: string, data: TransferEnrollmentDto, orgId: string) {
        const enrollment = await this.prisma.courseEnrollment.findFirst({
            where: {
                id,
                course: {
                    orgId,
                },
            },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        // Check if new user exists
        const newUser = await this.prisma.user.findUnique({
            where: { id: data.newUserId },
        });

        if (!newUser) {
            throw new NotFoundException('New user not found');
        }

        // Check if new user is already enrolled
        const existingEnrollment = await this.prisma.courseEnrollment.findUnique({
            where: {
                courseId_userId: {
                    courseId: enrollment.courseId,
                    userId: data.newUserId,
                },
            },
        });

        if (existingEnrollment) {
            throw new BadRequestException('New user is already enrolled in this course');
        }

        // Transfer enrollment
        const transferredEnrollment = await this.prisma.courseEnrollment.update({
            where: { id },
            data: {
                userId: data.newUserId,
                // Reset some fields for new user
                progress: 0,
                lastAccessedAt: null,
                // Keep track of transfer
                metadata: {
                    ...(enrollment.metadata as any),
                    transferredFrom: enrollment.userId,
                    transferredAt: new Date(),
                    transferReason: data.reason,
                },
            },
            include: this.getEnrollmentInclude(),
        });

        // Create audit log for transfer
        await this.prisma.auditLog.create({
            data: {
                orgId,
                userId: enrollment.userId, // Original user
                action: 'ENROLLMENT_TRANSFERRED',
                entityType: 'CourseEnrollment',
                entityId: id,
                metadata: {
                    fromUserId: enrollment.userId,
                    toUserId: data.newUserId,
                    reason: data.reason,
                },
            },
        });

        return this.enrichEnrollmentWithStats(transferredEnrollment);
    }

    async completeEnrollment(id: string, orgId: string) {
        const enrollment = await this.prisma.courseEnrollment.findFirst({
            where: {
                id,
                course: {
                    orgId,
                },
            },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        if (enrollment.status === EnrollmentStatus.COMPLETED) {
            throw new BadRequestException('Enrollment is already completed');
        }

        const completedEnrollment = await this.prisma.courseEnrollment.update({
            where: { id },
            data: {
                status: EnrollmentStatus.COMPLETED,
                completedAt: new Date(),
                certificateEligible: true,
                progress: 100,
            },
            include: this.getEnrollmentInclude(),
        });

        return this.enrichEnrollmentWithStats(completedEnrollment);
    }

    async uncompleteEnrollment(id: string, orgId: string) {
        const enrollment = await this.prisma.courseEnrollment.findFirst({
            where: {
                id,
                course: {
                    orgId,
                },
            },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        if (enrollment.status !== EnrollmentStatus.COMPLETED) {
            throw new BadRequestException('Enrollment is not completed');
        }

        const uncompletedEnrollment = await this.prisma.courseEnrollment.update({
            where: { id },
            data: {
                status: EnrollmentStatus.ACTIVE,
                completedAt: null,
                certificateEligible: false,
                certificateIssued: false,
                // Don't reset progress, keep it as is
            },
            include: this.getEnrollmentInclude(),
        });

        return this.enrichEnrollmentWithStats(uncompletedEnrollment);
    }

    async getEnrollmentProgress(id: string, userId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: { id },
            include: {
                course: {
                    include: {
                        modules: {
                            include: {
                                lessons: {
                                    include: {
                                        progress: {
                                            where: {
                                                enrollmentId: id,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                progressLogs: true,
            },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        // Check permission
        if (enrollment.userId !== userId) {
            const isInstructor = await this.prisma.courseInstructor.findFirst({
                where: {
                    courseId: enrollment.courseId,
                    userId,
                },
            });

            if (!isInstructor) {
                throw new ForbiddenException('You do not have permission to view this progress');
            }
        }

        // Calculate detailed progress
        const totalLessons = enrollment.course.modules.reduce(
            (sum, module) => sum + module.lessons.length, 0
        );

        const completedLessons = enrollment.course.modules.reduce(
            (sum, module) => sum + module.lessons.filter(
                lesson => lesson.progress.length > 0 && lesson.progress[0].completed
            ).length, 0
        );

        const progress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

        // Calculate time spent
        const timeSpent = enrollment.progressLogs.reduce(
            // (sum, log) => sum + (log.totalDuration || 0), 0
            (sum, log) => sum, 0
        ) / 60; // Convert to minutes

        return {
            enrollmentId: id,
            courseId: enrollment.courseId,
            userId: enrollment.userId,
            progress: Math.round(progress * 100) / 100,
            completedLessons,
            totalLessons,
            timeSpent: Math.round(timeSpent * 100) / 100,
            modules: enrollment.course.modules.map(module => ({
                id: module.id,
                title: module.title,
                lessons: module.lessons.map(lesson => ({
                    id: lesson.id,
                    title: lesson.title,
                    completed: lesson.progress.length > 0 && lesson.progress[0].completed,
                    completedAt: lesson.progress.length > 0 ? lesson.progress[0].completedAt : null,
                })),
            })),
            lastAccessed: enrollment.lastAccessedAt,
            startedAt: enrollment.startedAt,
            completedAt: enrollment.completedAt,
        };
    }

    async updateLastAccessed(id: string, userId: string) {
        const enrollment = await this.prisma.courseEnrollment.findUnique({
            where: { id },
        });

        if (!enrollment) {
            throw new NotFoundException('Enrollment not found');
        }

        if (enrollment.userId !== userId) {
            throw new ForbiddenException('You do not have permission to update this enrollment');
        }

        return this.prisma.courseEnrollment.update({
            where: { id },
            data: {
                lastAccessedAt: new Date(),
            },
        });
    }

    async getPlatformStatistics(filter: EnrollmentFilterDto, orgId: string) {
        const enrollments = await this.getEnrollments(filter, orgId);

        const totalEnrollments = enrollments.length;
        const activeEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE).length;
        const completedEnrollments = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length;

        const completionRate = totalEnrollments > 0
            ? (completedEnrollments / totalEnrollments) * 100
            : 0;

        const averageProgress = enrollments.length > 0
            ? enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length
            : 0;

        // Calculate revenue
        const revenue = enrollments.reduce((sum, e) =>
            sum + (e.pricePaid || 0), 0
        );

        return {
            totalEnrollments,
            activeEnrollments,
            completedEnrollments,
            completionRate: Math.round(completionRate * 100) / 100,
            averageProgress: Math.round(averageProgress * 100) / 100,
            averageTimeToComplete: 0, // You would need to calculate this
            revenue: Math.round(revenue * 100) / 100,
            refunds: 0,
            netRevenue: Math.round(revenue * 100) / 100,
        };
    }

    private getEnrollmentInclude() {
        return {
            course: {
                select: {
                    id: true,
                    title: true,
                    thumbnail: true,
                    duration: true,
                    totalLessons: true,
                    totalStudents: true,
                    orgId: true,
                },
            },
            user: {
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                },
            },
        };
    }

    private async enrichEnrollmentWithStats(enrollment: any) {
        // Get completed lessons count
        const completedLessons = await this.prisma.lessonProgress.count({
            where: {
                enrollmentId: enrollment.id,
                completed: true,
            },
        });

        // Get total lessons in course
        const totalLessons = await this.prisma.lesson.count({
            where: {
                module: {
                    courseId: enrollment.courseId,
                },
            },
        });

        // Calculate time spent
        const timeSpent = await this.prisma.lessonView.aggregate({
            where: {
                enrollmentId: enrollment.id,
            },
            _sum: {
                totalDuration: true,
            },
        });

        const timeSpentMinutes = timeSpent._sum.totalDuration
            ? timeSpent._sum.totalDuration / 60
            : 0;

        // Calculate progress based on completed lessons
        const progress = totalLessons > 0
            ? Math.min(100, (completedLessons / totalLessons) * 100)
            : enrollment.progress;

        // Update progress if different
        if (Math.abs(progress - enrollment.progress) > 0.1) {
            await this.prisma.courseEnrollment.update({
                where: { id: enrollment.id },
                data: { progress },
            });
        }

        return {
            ...enrollment,
            progress: Math.round(progress * 100) / 100,
            completedLessons,
            totalLessons,
            timeSpent: Math.round(timeSpentMinutes * 100) / 100,
        };
    }

    private async isUserAdmin(userId: string, orgId: string | null): Promise<boolean> {
        if (!orgId) return false; // Public courses have no admins
        const membership = await this.prisma.membership.findFirst({
            where: {
                userId,
                orgId,
                role: {
                    name: 'System Administrator',
                },
            },
        });

        return !!membership;
    }


    async getUserEnrollmentsGlobal(userId: string) {
        // Fetch all enrollments for the user, including those from any org AND public courses (orgId = null)
        const enrollments = await this.prisma.courseEnrollment.findMany({
            where: { userId },
            include: {
                course: {
                    select: {
                        id: true,
                        title: true,
                        thumbnail: true,
                        duration: true,
                        totalLessons: true,
                        orgId: true,
                        // etc.
                    },
                },
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatar: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Enrich each enrollment with stats (completed lessons, progress, etc.)
        return Promise.all(enrollments.map(e => this.enrichEnrollmentWithStats(e)));
    }
}