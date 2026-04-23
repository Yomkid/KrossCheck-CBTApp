import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { QuerySessionsDto } from './dto/query-sessions.dto';

@Injectable()
export class SessionsService {
    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,
    ) { }

    async list(orgId: string, query: QuerySessionsDto) {
        const where: any = { orgId };

        if (query.isActive !== undefined) {
            where.isActive = query.isActive === 'true' || query.isActive === true;
        }

        if (query.search) {
            where.name = { contains: query.search, mode: 'insensitive' };
        }

        const skip = query.skip ? Number(query.skip) : 0;
        const take = query.take ? Number(query.take) : 25;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.academicSession.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take,
                include: {
                    _count: {
                        select: {
                            terms: true,
                            enrollments: true,
                        },
                    },
                },
            }),
            this.prisma.academicSession.count({ where }),
        ]);

        const transformed = items.map((s) => ({
            ...s,
            termCount: s._count.terms,
            enrollmentCount: s._count.enrollments,
            _count: undefined,
        }));

        return { items: transformed, total };
    }

    async getOne(orgId: string, sessionId: string) {
        const session = await this.prisma.academicSession.findUnique({
            where: { id: sessionId },
            include: {
                terms: {
                    orderBy: { order: 'asc' },
                },
                _count: {
                    select: {
                        enrollments: true,
                    },
                },
            },
        });

        if (!session || session.orgId !== orgId) {
            throw new NotFoundException('Academic session not found in this organization');
        }

        return {
            ...session,
            enrollmentCount: session._count.enrollments,
            _count: undefined,
        };
    }

    async create(orgId: string, userId: string, dto: CreateSessionDto, req?: any) {
        // Check for duplicate session name in this org
        const existing = await this.prisma.academicSession.findUnique({
            where: { orgId_name: { orgId, name: dto.name } },
        });

        if (existing) {
            throw new BadRequestException(
                `A session named "${dto.name}" already exists in this organization`,
            );
        }

        // If isActive is true, deactivate all others first
        if (dto.isActive) {
            await this.prisma.academicSession.updateMany({
                where: { orgId, isActive: true },
                data: { isActive: false },
            });
        }

        const created = await this.prisma.academicSession.create({
            data: {
                orgId,
                name: dto.name,
                startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
                endDate: dto.endDate ? new Date(dto.endDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                isActive: dto.isActive ?? false,
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'ACADEMIC_SESSION_CREATED',
            entityType: 'AcademicSession',
            entityId: created.id,
            entityName: created.name,
            metadata: { isActive: created.isActive },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return created;
    }

    async update(
        orgId: string,
        sessionId: string,
        userId: string,
        dto: UpdateSessionDto,
        req?: any,
    ) {
        const session = await this.prisma.academicSession.findUnique({
            where: { id: sessionId },
        });

        if (!session || session.orgId !== orgId) {
            throw new NotFoundException('Academic session not found in this organization');
        }

        // Check name uniqueness if name is being changed
        if (dto.name && dto.name !== session.name) {
            const existing = await this.prisma.academicSession.findUnique({
                where: { orgId_name: { orgId, name: dto.name } },
            });
            if (existing) {
                throw new BadRequestException(
                    `A session named "${dto.name}" already exists in this organization`,
                );
            }
        }

        const updated = await this.prisma.academicSession.update({
            where: { id: sessionId },
            data: {
                name: dto.name ?? session.name,
                startDate: dto.startDate ? new Date(dto.startDate) : session.startDate,
                endDate: dto.endDate ? new Date(dto.endDate) : session.endDate,
                isActive: dto.isActive ?? session.isActive,
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'ACADEMIC_SESSION_UPDATED',
            entityType: 'AcademicSession',
            entityId: updated.id,
            entityName: updated.name,
            metadata: { changes: dto },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return updated;
    }

    async activate(orgId: string, sessionId: string, userId: string, req?: any) {
        const session = await this.prisma.academicSession.findUnique({
            where: { id: sessionId },
        });

        if (!session || session.orgId !== orgId) {
            throw new NotFoundException('Academic session not found in this organization');
        }

        if (session.isActive) {
            throw new BadRequestException('This session is already active');
        }

        // Deactivate all sessions in this org, then activate the target
        const [, activated] = await this.prisma.$transaction([
            this.prisma.academicSession.updateMany({
                where: { orgId, isActive: true },
                data: { isActive: false },
            }),
            this.prisma.academicSession.update({
                where: { id: sessionId },
                data: { isActive: true },
            }),
        ]);

        await this.audit.log({
            orgId,
            userId,
            action: 'ACADEMIC_SESSION_ACTIVATED',
            entityType: 'AcademicSession',
            entityId: activated.id,
            entityName: activated.name,
            metadata: {},
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return activated;
    }

    async remove(orgId: string, sessionId: string, userId: string, req?: any) {
        const session = await this.prisma.academicSession.findUnique({
            where: { id: sessionId },
            include: {
                _count: {
                    select: { enrollments: true },
                },
            },
        });

        if (!session || session.orgId !== orgId) {
            throw new NotFoundException('Academic session not found in this organization');
        }

        if (session.isActive) {
            throw new BadRequestException('Cannot delete the active session');
        }

        if (session._count.enrollments > 0) {
            throw new BadRequestException(
                'Cannot delete a session that has student enrollments',
            );
        }

        await this.prisma.academicSession.delete({ where: { id: sessionId } });

        await this.audit.log({
            orgId,
            userId,
            action: 'ACADEMIC_SESSION_DELETED',
            entityType: 'AcademicSession',
            entityId: session.id,
            entityName: session.name,
            metadata: {},
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return { success: true };
    }

    // Helper used by other services to resolve the active session
    async getActiveSession(orgId: string) {
        const session = await this.prisma.academicSession.findFirst({
            where: { orgId, isActive: true },
            include: {
                terms: {
                    where: { isActive: true },
                    take: 1,
                },
            },
        });

        if (!session) {
            throw new NotFoundException(
                'No active academic session found for this organization',
            );
        }

        return session;
    }
}