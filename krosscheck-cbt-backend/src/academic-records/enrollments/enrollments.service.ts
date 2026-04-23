import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { QueryEnrollmentsDto } from './dto/query-enrollments.dto';
import { PromoteStudentDto } from './dto/promote-student.dto';
import { BulkPromoteDto } from './dto/bulk-promote.dto';

const TERMINAL_STATUSES = ['PROMOTED', 'REPEATED', 'GRADUATED', 'TRANSFERRED', 'WITHDRAWN'];

@Injectable()
export class EnrollmentsService {
    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,
    ) { }

    // ─── Guard helper ─────────────────────────────────────────────────────────────
    private async resolveEnrollment(orgId: string, enrollmentId: string) {
        const enrollment = await this.prisma.studentEnrollment.findUnique({
            where: { id: enrollmentId },
            include: {
                student: { select: { id: true, orgId: true, studentCode: true, currentClassId: true } },
                class: { select: { id: true, name: true, section: true } },
                session: { select: { id: true, name: true } },
            },
        });

        if (!enrollment || enrollment.student.orgId !== orgId) {
            throw new NotFoundException('Enrollment not found in this organization');
        }

        return enrollment;
    }

    // ─── List ─────────────────────────────────────────────────────────────────────
    async list(orgId: string, query: QueryEnrollmentsDto) {
        const where: any = {
            student: { orgId },
        };

        if (query.studentId) where.studentId = query.studentId;
        if (query.classId) where.classId = query.classId;
        if (query.sessionId) where.sessionId = query.sessionId;
        if (query.status) where.status = query.status;

        const skip = query.skip ? Number(query.skip) : 0;
        const take = query.take ? Number(query.take) : 25;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.studentEnrollment.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take,
                include: {
                    student: {
                        select: {
                            id: true,
                            studentCode: true,
                            user: {
                                select: { id: true, firstName: true, lastName: true, avatar: true },
                            },
                        },
                    },
                    class: { select: { id: true, name: true, section: true } },
                    session: { select: { id: true, name: true } },
                    term: { select: { id: true, name: true } },
                },
            }),
            this.prisma.studentEnrollment.count({ where }),
        ]);

        return { items, total };
    }

    // ─── Get one ──────────────────────────────────────────────────────────────────
    async getOne(orgId: string, enrollmentId: string) {
        const enrollment = await this.prisma.studentEnrollment.findUnique({
            where: { id: enrollmentId },
            include: {
                student: {
                    select: {
                        id: true,
                        studentCode: true,
                        orgId: true,
                        user: {
                            select: { id: true, firstName: true, lastName: true, email: true, avatar: true },
                        },
                    },
                },
                class: { select: { id: true, name: true, section: true, level: true } },
                session: { select: { id: true, name: true, isActive: true } },
                term: { select: { id: true, name: true, isActive: true } },
            },
        });

        if (!enrollment || enrollment.student.orgId !== orgId) {
            throw new NotFoundException('Enrollment not found in this organization');
        }

        return enrollment;
    }

    // ─── Create (enroll a student) ────────────────────────────────────────────────
    async create(
        orgId: string,
        userId: string,
        dto: CreateEnrollmentDto,
        req?: any,
    ) {
        // Verify student belongs to org
        const student = await this.prisma.studentProfile.findUnique({
            where: { id: dto.studentId },
        });
        if (!student || student.orgId !== orgId) {
            throw new NotFoundException('Student not found in this organization');
        }

        if (student.status !== 'ACTIVE') {
            throw new BadRequestException(
                `Cannot enroll a student with status "${student.status}". Student must be ACTIVE.`,
            );
        }

        // Verify class belongs to org
        const cls = await this.prisma.academicClass.findUnique({
            where: { id: dto.classId },
        });
        if (!cls || cls.orgId !== orgId) {
            throw new NotFoundException('Class not found in this organization');
        }

        // Verify session belongs to org
        const session = await this.prisma.academicSession.findUnique({
            where: { id: dto.sessionId },
        });
        if (!session || session.orgId !== orgId) {
            throw new NotFoundException('Session not found in this organization');
        }

        // Enforce one active enrollment per student per session
        const existingEnrollment = await this.prisma.studentEnrollment.findUnique({
            where: { studentId_sessionId: { studentId: dto.studentId, sessionId: dto.sessionId } },
        });
        if (existingEnrollment) {
            throw new BadRequestException(
                'This student is already enrolled in this session',
            );
        }

        const [enrollment] = await this.prisma.$transaction([
            this.prisma.studentEnrollment.create({
                data: {
                    studentId: dto.studentId,
                    classId: dto.classId,
                    sessionId: dto.sessionId,
                    termId: dto.termId,
                    status: 'ACTIVE',
                    note: dto.note,
                },
                include: {
                    student: {
                        select: {
                            id: true,
                            studentCode: true,
                            user: { select: { id: true, firstName: true, lastName: true } },
                        },
                    },
                    class: { select: { id: true, name: true, section: true } },
                    session: { select: { id: true, name: true } },
                },
            }),
            // Sync currentClassId on the student profile
            this.prisma.studentProfile.update({
                where: { id: dto.studentId },
                data: { currentClassId: dto.classId },
            }),
        ]);

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_ENROLLED',
            entityType: 'StudentEnrollment',
            entityId: enrollment.id,
            entityName: `${enrollment.student.studentCode} → ${enrollment.class.name} (${enrollment.session.name})`,
            metadata: {
                studentId: dto.studentId,
                classId: dto.classId,
                sessionId: dto.sessionId,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return enrollment;
    }

    // ─── Promote single student ───────────────────────────────────────────────────
    async promote(
        orgId: string,
        enrollmentId: string,
        userId: string,
        dto: PromoteStudentDto,
        req?: any,
    ) {
        const enrollment = await this.resolveEnrollment(orgId, enrollmentId);

        if (enrollment.status !== 'ACTIVE') {
            throw new BadRequestException(
                `Cannot promote an enrollment with status "${enrollment.status}". Only ACTIVE enrollments can be promoted.`,
            );
        }

        // Verify the target session
        const newSession = await this.prisma.academicSession.findUnique({
            where: { id: dto.newSessionId },
        });
        if (!newSession || newSession.orgId !== orgId) {
            throw new NotFoundException('Target session not found in this organization');
        }

        // Resolve target class: use dto.toClassId if provided, else follow progression map
        let toClassId = dto.toClassId;

        if (!toClassId) {
            const progression = await this.prisma.classProgression.findUnique({
                where: { orgId_fromClassId: { orgId, fromClassId: enrollment.classId } },
            });
            if (!progression) {
                throw new BadRequestException(
                    `No progression rule found for class "${enrollment.class.name}". Either set a progression or pass toClassId explicitly.`,
                );
            }
            toClassId = progression.toClassId;
        } else {
            // Verify toClassId belongs to org
            const toClass = await this.prisma.academicClass.findUnique({
                where: { id: toClassId },
            });
            if (!toClass || toClass.orgId !== orgId) {
                throw new NotFoundException('Target class not found in this organization');
            }
        }

        // Check student isn't already enrolled in the new session
        const alreadyEnrolled = await this.prisma.studentEnrollment.findUnique({
            where: {
                studentId_sessionId: {
                    studentId: enrollment.studentId,
                    sessionId: dto.newSessionId,
                },
            },
        });
        if (alreadyEnrolled) {
            throw new BadRequestException(
                'Student is already enrolled in the target session',
            );
        }

        const [, newEnrollment] = await this.prisma.$transaction([
            // Close old enrollment
            this.prisma.studentEnrollment.update({
                where: { id: enrollmentId },
                data: {
                    status: 'PROMOTED',
                    promotedBy: userId,
                    promotedAt: new Date(),
                    note: dto.note,
                },
            }),
            // Create new enrollment
            this.prisma.studentEnrollment.create({
                data: {
                    studentId: enrollment.studentId,
                    classId: toClassId,
                    sessionId: dto.newSessionId,
                    status: 'ACTIVE',
                },
                include: {
                    student: {
                        select: {
                            id: true,
                            studentCode: true,
                            user: { select: { id: true, firstName: true, lastName: true } },
                        },
                    },
                    class: { select: { id: true, name: true, section: true } },
                    session: { select: { id: true, name: true } },
                },
            }),
            // Update student's currentClassId
            this.prisma.studentProfile.update({
                where: { id: enrollment.studentId },
                data: { currentClassId: toClassId },
            }),
        ]);

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_PROMOTED',
            entityType: 'StudentEnrollment',
            entityId: newEnrollment.id,
            entityName: `${newEnrollment.student.studentCode} → ${newEnrollment.class.name} (${newEnrollment.session.name})`,
            metadata: {
                studentId: enrollment.studentId,
                fromClassId: enrollment.classId,
                toClassId,
                fromSessionId: enrollment.sessionId,
                toSessionId: dto.newSessionId,
                previousEnrollmentId: enrollmentId,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return newEnrollment;
    }

    // ─── Repeat student (same class, new session) ─────────────────────────────────
    async repeat(
        orgId: string,
        enrollmentId: string,
        userId: string,
        dto: PromoteStudentDto,
        req?: any,
    ) {
        const enrollment = await this.resolveEnrollment(orgId, enrollmentId);

        if (enrollment.status !== 'ACTIVE') {
            throw new BadRequestException(
                `Cannot repeat an enrollment with status "${enrollment.status}". Only ACTIVE enrollments can be repeated.`,
            );
        }

        const newSession = await this.prisma.academicSession.findUnique({
            where: { id: dto.newSessionId },
        });
        if (!newSession || newSession.orgId !== orgId) {
            throw new NotFoundException('Target session not found in this organization');
        }

        const alreadyEnrolled = await this.prisma.studentEnrollment.findUnique({
            where: {
                studentId_sessionId: {
                    studentId: enrollment.studentId,
                    sessionId: dto.newSessionId,
                },
            },
        });
        if (alreadyEnrolled) {
            throw new BadRequestException(
                'Student is already enrolled in the target session',
            );
        }

        const [, newEnrollment] = await this.prisma.$transaction([
            this.prisma.studentEnrollment.update({
                where: { id: enrollmentId },
                data: {
                    status: 'REPEATED',
                    promotedBy: userId,
                    promotedAt: new Date(),
                    note: dto.note ?? 'Student is repeating this class',
                },
            }),
            // Same class, new session
            this.prisma.studentEnrollment.create({
                data: {
                    studentId: enrollment.studentId,
                    classId: enrollment.classId, // same class
                    sessionId: dto.newSessionId,
                    status: 'ACTIVE',
                    note: dto.note,
                },
                include: {
                    student: {
                        select: {
                            id: true,
                            studentCode: true,
                            user: { select: { id: true, firstName: true, lastName: true } },
                        },
                    },
                    class: { select: { id: true, name: true, section: true } },
                    session: { select: { id: true, name: true } },
                },
            }),
            // currentClassId stays the same — no update needed
        ]);

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_REPEATED',
            entityType: 'StudentEnrollment',
            entityId: newEnrollment.id,
            entityName: `${newEnrollment.student.studentCode} repeating ${newEnrollment.class.name} (${newEnrollment.session.name})`,
            metadata: {
                studentId: enrollment.studentId,
                classId: enrollment.classId,
                fromSessionId: enrollment.sessionId,
                toSessionId: dto.newSessionId,
                previousEnrollmentId: enrollmentId,
                note: dto.note,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return newEnrollment;
    }

    // ─── Bulk promote entire class ────────────────────────────────────────────────
    async bulkPromote(
        orgId: string,
        userId: string,
        dto: BulkPromoteDto,
        req?: any,
    ) {
        // Verify class
        const cls = await this.prisma.academicClass.findUnique({
            where: { id: dto.fromClassId },
        });
        if (!cls || cls.orgId !== orgId) {
            throw new NotFoundException('Class not found in this organization');
        }

        // Verify sessions
        const [fromSession, toSession] = await Promise.all([
            this.prisma.academicSession.findUnique({ where: { id: dto.fromSessionId } }),
            this.prisma.academicSession.findUnique({ where: { id: dto.toSessionId } }),
        ]);

        if (!fromSession || fromSession.orgId !== orgId) {
            throw new NotFoundException('Source session not found');
        }
        if (!toSession || toSession.orgId !== orgId) {
            throw new NotFoundException('Target session not found');
        }

        // Resolve target class
        let toClassId = dto.toClassId;
        if (!toClassId) {
            const progression = await this.prisma.classProgression.findUnique({
                where: { orgId_fromClassId: { orgId, fromClassId: dto.fromClassId } },
            });
            if (!progression) {
                throw new BadRequestException(
                    `No progression rule for class "${cls.name}". Set a progression or pass toClassId explicitly.`,
                );
            }
            toClassId = progression.toClassId;
        }

        // Get all ACTIVE enrollments in this class + session
        const enrollments = await this.prisma.studentEnrollment.findMany({
            where: {
                classId: dto.fromClassId,
                sessionId: dto.fromSessionId,
                status: 'ACTIVE',
            },
            include: {
                student: {
                    select: { id: true, studentCode: true, status: true },
                },
            },
        });

        if (!enrollments.length) {
            throw new BadRequestException(
                'No active enrollments found in this class and session',
            );
        }

        const results: {
            success: boolean;
            studentCode: string;
            enrollmentId?: string;
            error?: string;
        }[] = [];

        let promoted = 0;

        for (const enrollment of enrollments) {
            try {
                // Skip students that already have an enrollment in the target session
                const alreadyEnrolled = await this.prisma.studentEnrollment.findUnique({
                    where: {
                        studentId_sessionId: {
                            studentId: enrollment.studentId,
                            sessionId: dto.toSessionId,
                        },
                    },
                });

                if (alreadyEnrolled) {
                    results.push({
                        success: false,
                        studentCode: enrollment.student.studentCode,
                        error: 'Already enrolled in target session',
                    });
                    continue;
                }

                const [, newEnrollment] = await this.prisma.$transaction([
                    this.prisma.studentEnrollment.update({
                        where: { id: enrollment.id },
                        data: {
                            status: 'PROMOTED',
                            promotedBy: userId,
                            promotedAt: new Date(),
                            note: dto.note ?? `Bulk promotion to ${toSession.name}`,
                        },
                    }),
                    this.prisma.studentEnrollment.create({
                        data: {
                            studentId: enrollment.studentId,
                            classId: toClassId!,
                            sessionId: dto.toSessionId,
                            status: 'ACTIVE',
                        },
                    }),
                    this.prisma.studentProfile.update({
                        where: { id: enrollment.studentId },
                        data: { currentClassId: toClassId },
                    }),
                ]);

                results.push({
                    success: true,
                    studentCode: enrollment.student.studentCode,
                    enrollmentId: newEnrollment.id,
                });
                promoted++;
            } catch (err: any) {
                results.push({
                    success: false,
                    studentCode: enrollment.student.studentCode,
                    error: err.message,
                });
            }
        }

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENTS_BULK_PROMOTED',
            entityType: 'StudentEnrollment',
            entityId: dto.fromClassId,
            entityName: `Bulk promotion: ${cls.name} (${fromSession.name}) → ${toSession.name}`,
            metadata: {
                fromClassId: dto.fromClassId,
                toClassId,
                fromSessionId: dto.fromSessionId,
                toSessionId: dto.toSessionId,
                total: enrollments.length,
                promoted,
                errors: results.filter((r) => !r.success).length,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return {
            total: enrollments.length,
            promoted,
            errors: results.filter((r) => !r.success),
            results,
        };
    }

    // ─── Update status (transfer / withdraw) ──────────────────────────────────────
    async updateStatus(
        orgId: string,
        enrollmentId: string,
        userId: string,
        dto: { status: string; note?: string },
        req?: any,
    ) {
        const allowed = ['TRANSFERRED', 'WITHDRAWN'];
        if (!allowed.includes(dto.status)) {
            throw new BadRequestException(
                `Status must be one of: ${allowed.join(', ')}`,
            );
        }

        const enrollment = await this.resolveEnrollment(orgId, enrollmentId);

        if (TERMINAL_STATUSES.includes(enrollment.status)) {
            throw new BadRequestException(
                `Cannot update an enrollment that is already "${enrollment.status}"`,
            );
        }

        const updated = await this.prisma.studentEnrollment.update({
            where: { id: enrollmentId },
            data: {
                status: dto.status,
                note: dto.note,
                promotedBy: userId,
                promotedAt: new Date(),
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: `STUDENT_ENROLLMENT_${dto.status}`,
            entityType: 'StudentEnrollment',
            entityId: updated.id,
            entityName: enrollment.student.studentCode,
            metadata: {
                previousStatus: enrollment.status,
                newStatus: dto.status,
                note: dto.note,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return updated;
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    async remove(orgId: string, enrollmentId: string, userId: string, req?: any) {
        const enrollment = await this.resolveEnrollment(orgId, enrollmentId);

        // Check for any scores tied to this student + session
        const scoreCount = await this.prisma.academicScore.count({
            where: {
                studentId: enrollment.studentId,
                term: { sessionId: enrollment.sessionId },
            },
        });

        if (scoreCount > 0) {
            throw new BadRequestException(
                'Cannot delete an enrollment that has scores recorded. Use WITHDRAWN status instead.',
            );
        }

        await this.prisma.studentEnrollment.delete({ where: { id: enrollmentId } });

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_ENROLLMENT_DELETED',
            entityType: 'StudentEnrollment',
            entityId: enrollmentId,
            entityName: enrollment.student.studentCode,
            metadata: {
                classId: enrollment.classId,
                sessionId: enrollment.sessionId,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return { success: true };
    }
}