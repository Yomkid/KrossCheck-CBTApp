import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { QueryStudentsDto } from './dto/query-students.dto';
import { Prisma } from '@prisma/client';

const VALID_STATUSES = ['ACTIVE', 'GRADUATED', 'WITHDRAWN', 'SUSPENDED'];

@Injectable()
export class StudentsService {
    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,
    ) { }

    // ─── Guard helper ─────────────────────────────────────────────────────────────
    private async resolveStudent(orgId: string, studentId: string) {
        const student = await this.prisma.studentProfile.findUnique({
            where: { id: studentId },
        });
        if (!student || student.orgId !== orgId) {
            throw new NotFoundException('Student profile not found in this organization');
        }
        return student;
    }

    // ─── List ─────────────────────────────────────────────────────────────────────
    async list(orgId: string, query: QueryStudentsDto) {
        const where: any = { orgId };

        if (query.status) {
            where.status = query.status;
        }

        if (query.classId) {
            where.currentClassId = query.classId;
        }

        if (query.search) {
            where.OR = [
                { studentCode: { contains: query.search, mode: 'insensitive' } },
                {
                    user: {
                        OR: [
                            { firstName: { contains: query.search, mode: 'insensitive' } },
                            { lastName: { contains: query.search, mode: 'insensitive' } },
                            { email: { contains: query.search, mode: 'insensitive' } },
                        ],
                    },
                },
            ];
        }

        const skip = query.skip ? Number(query.skip) : 0;
        const take = query.take ? Number(query.take) : 25;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.studentProfile.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take,
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                            avatar: true,
                            phone: true,
                        },
                    },
                    currentClass: {
                        select: { id: true, name: true, section: true },
                    },
                    _count: {
                        select: { enrollments: true },
                    },
                },
            }),
            this.prisma.studentProfile.count({ where }),
        ]);

        const transformed = items.map((s) => ({
            ...s,
            enrollmentCount: s._count.enrollments,
            _count: undefined,
        }));

        return { items: transformed, total };
    }

    // ─── Get one ──────────────────────────────────────────────────────────────────
    async getOne(orgId: string, studentId: string) {
        const student = await this.prisma.studentProfile.findUnique({
            where: { id: studentId },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        avatar: true,
                        phone: true,
                        createdAt: true,
                    },
                },
                currentClass: {
                    select: { id: true, name: true, section: true, level: true },
                },
                enrollments: {
                    orderBy: { createdAt: 'desc' },
                    include: {
                        class: { select: { id: true, name: true, section: true } },
                        session: { select: { id: true, name: true } },
                        term: { select: { id: true, name: true } },
                    },
                },
                _count: {
                    select: {
                        scores: true,
                        results: true,
                        summaries: true,
                    },
                },
            },
        });

        if (!student || student.orgId !== orgId) {
            throw new NotFoundException('Student profile not found in this organization');
        }

        return {
            ...student,
            scoreCount: student._count.scores,
            resultCount: student._count.results,
            summaryCount: student._count.summaries,
            _count: undefined,
        };
    }

    // ─── Create ───────────────────────────────────────────────────────────────────
    async create(
        orgId: string,
        userId: string,
        dto: CreateStudentDto,
        req?: any,
    ) {
        // Verify the user exists and belongs to this org
        const membership = await this.prisma.membership.findUnique({
            where: { userId_orgId: { userId: dto.userId, orgId } },
            include: {
                user: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
        });

        if (!membership) {
            throw new NotFoundException(
                'User not found in this organization. The user must be a member of the org before creating a student profile.',
            );
        }

        // Check if this user already has a student profile in this org
        const existing = await this.prisma.studentProfile.findFirst({
            where: { userId: dto.userId, orgId },
        });

        if (existing) {
            throw new BadRequestException(
                'This user already has a student profile in this organization',
            );
        }

        // Check for duplicate student code
        if (dto.studentCode) {
            const existingCode = await this.prisma.studentProfile.findUnique({
                where: { orgId_studentCode: { orgId, studentCode: dto.studentCode } },
            });
            if (existingCode) {
                throw new BadRequestException(
                    `Student code "${dto.studentCode}" is already in use in this organization`,
                );
            }
        }

        // Validate current class if provided
        if (dto.currentClassId) {
            const cls = await this.prisma.academicClass.findUnique({
                where: { id: dto.currentClassId },
            });
            if (!cls || cls.orgId !== orgId) {
                throw new NotFoundException('Class not found in this organization');
            }
        }

        // Auto-generate student code if not provided: ORG_PREFIX/YEAR/SEQUENCE
        const studentCode = dto.studentCode ?? (await this.generateStudentCode(orgId));

        const created = await this.prisma.studentProfile.create({
            data: {
                userId: dto.userId,
                orgId,
                studentCode,
                passportUrl: dto.passportUrl,
                currentClassId: dto.currentClassId,
                admittedAt: dto.admittedAt ? new Date(dto.admittedAt) : new Date(),
                status: 'ACTIVE',
                metadata: dto.metadata,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        avatar: true,
                    },
                },
                currentClass: {
                    select: { id: true, name: true, section: true },
                },
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_PROFILE_CREATED',
            entityType: 'StudentProfile',
            entityId: created.id,
            entityName: `${membership.user.firstName} ${membership.user.lastName} (${studentCode})`,
            metadata: {
                studentCode,
                currentClassId: dto.currentClassId,
                targetUserId: dto.userId,
            },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return created;
    }

    // ─── Update ───────────────────────────────────────────────────────────────────
    async update(
        orgId: string,
        studentId: string,
        userId: string,
        dto: UpdateStudentDto,
        req?: any,
    ) {
        const student = await this.resolveStudent(orgId, studentId);

        // Check student code uniqueness if changing
        if (dto.studentCode && dto.studentCode !== student.studentCode) {
            const existing = await this.prisma.studentProfile.findUnique({
                where: { orgId_studentCode: { orgId, studentCode: dto.studentCode } },
            });
            if (existing) {
                throw new BadRequestException(
                    `Student code "${dto.studentCode}" is already in use`,
                );
            }
        }

        // Validate new class if provided
        if (dto.currentClassId && dto.currentClassId !== student.currentClassId) {
            const cls = await this.prisma.academicClass.findUnique({
                where: { id: dto.currentClassId },
            });
            if (!cls || cls.orgId !== orgId) {
                throw new NotFoundException('Class not found in this organization');
            }
        }

        const updated = await this.prisma.studentProfile.update({
            where: { id: studentId },
            data: {
                studentCode: dto.studentCode ?? student.studentCode,
                passportUrl: dto.passportUrl ?? student.passportUrl,
                currentClassId: dto.currentClassId ?? student.currentClassId,
                admittedAt: dto.admittedAt ? new Date(dto.admittedAt) : student.admittedAt,
                metadata: dto.metadata !== undefined
                    ? (dto.metadata ?? Prisma.JsonNull)  // Use Prisma.JsonNull instead of null
                    : undefined,
            },
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, email: true, avatar: true },
                },
                currentClass: { select: { id: true, name: true, section: true } },
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_PROFILE_UPDATED',
            entityType: 'StudentProfile',
            entityId: updated.id,
            entityName: updated.studentCode,
            metadata: { changes: dto },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return updated;
    }

    // ─── Update status ────────────────────────────────────────────────────────────
    async updateStatus(
        orgId: string,
        studentId: string,
        userId: string,
        dto: { status: string; note?: string },
        req?: any,
    ) {
        if (!VALID_STATUSES.includes(dto.status)) {
            throw new BadRequestException(
                `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
            );
        }

        const student = await this.resolveStudent(orgId, studentId);

        const data: any = { status: dto.status };

        if (dto.status === 'GRADUATED') {
            data.graduatedAt = new Date();
        }

        const updated = await this.prisma.studentProfile.update({
            where: { id: studentId },
            data,
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, email: true },
                },
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_STATUS_CHANGED',
            entityType: 'StudentProfile',
            entityId: updated.id,
            entityName: updated.studentCode,
            metadata: {
                previousStatus: student.status,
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
    async remove(orgId: string, studentId: string, userId: string, req?: any) {
        const student = await this.prisma.studentProfile.findUnique({
            where: { id: studentId },
            include: {
                _count: {
                    select: {
                        enrollments: true,
                        scores: true,
                        results: true,
                    },
                },
            },
        });

        if (!student || student.orgId !== orgId) {
            throw new NotFoundException('Student profile not found in this organization');
        }

        const hasData =
            student._count.enrollments > 0 ||
            student._count.scores > 0 ||
            student._count.results > 0;

        if (hasData) {
            throw new BadRequestException(
                'Cannot delete a student profile that has enrollment records or academic data. Set status to WITHDRAWN instead.',
            );
        }

        await this.prisma.studentProfile.delete({ where: { id: studentId } });

        await this.audit.log({
            orgId,
            userId,
            action: 'STUDENT_PROFILE_DELETED',
            entityType: 'StudentProfile',
            entityId: student.id,
            entityName: student.studentCode,
            metadata: {},
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return { success: true };
    }

    // ─── Auto-generate student code ───────────────────────────────────────────────
    // Format: year/sequence e.g. 2025/0001
    private async generateStudentCode(orgId: string): Promise<string> {
        const year = new Date().getFullYear();
        const prefix = `${year}`;

        const last = await this.prisma.studentProfile.findFirst({
            where: {
                orgId,
                studentCode: { startsWith: prefix },
            },
            orderBy: { studentCode: 'desc' },
        });

        let sequence = 1;
        if (last) {
            const parts = last.studentCode.split('/');
            const lastSeq = parseInt(parts[parts.length - 1], 10);
            if (!isNaN(lastSeq)) sequence = lastSeq + 1;
        }

        return `${prefix}/${String(sequence).padStart(4, '0')}`;
    }

    // ─── Helper: resolve student for other services ───────────────────────────────
    async resolveStudentById(orgId: string, studentId: string) {
        return this.resolveStudent(orgId, studentId);
    }
}