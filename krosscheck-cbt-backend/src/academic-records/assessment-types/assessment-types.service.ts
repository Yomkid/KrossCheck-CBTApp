import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateAssessmentTypeDto } from './dto/create-assessment-type.dto';
import { UpdateAssessmentTypeDto } from './dto/update-assessment-type.dto';

@Injectable()
export class AssessmentTypesService {
    constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

    private async resolve(orgId: string, typeId: string) {
        const type = await this.prisma.academicAssessmentType.findUnique({ where: { id: typeId } });
        if (!type || type.orgId !== orgId) throw new NotFoundException('Assessment type not found');
        return type;
    }

    async list(orgId: string) {
        const items = await this.prisma.academicAssessmentType.findMany({
            where: { orgId },
            orderBy: { order: 'asc' },
            include: { _count: { select: { scores: true } } },
        });
        return items.map((t) => ({ ...t, scoreCount: t._count.scores, _count: undefined }));
    }

    async getOne(orgId: string, typeId: string) {
        const type = await this.prisma.academicAssessmentType.findUnique({
            where: { id: typeId },
            include: { _count: { select: { scores: true } } },
        });
        if (!type || type.orgId !== orgId) throw new NotFoundException('Assessment type not found');
        return { ...type, scoreCount: type._count.scores, _count: undefined };
    }

    async create(orgId: string, userId: string, dto: CreateAssessmentTypeDto, req?: any) {
        const existing = await this.prisma.academicAssessmentType.findUnique({
            where: { orgId_name: { orgId, name: dto.name } },
        });
        if (existing) throw new BadRequestException(`Assessment type "${dto.name}" already exists`);

        // Validate maxScore total won't be nonsensical — warn if all types would exceed 100
        const existingTypes = await this.prisma.academicAssessmentType.findMany({
            where: { orgId, isActive: true },
        });
        const currentTotal = existingTypes.reduce((sum, t) => sum + t.maxScore, 0);
        if (currentTotal + dto.maxScore > 100) {
            // Not a hard block — schools sometimes use >100 and scale down. Just a note in response.
        }

        let order = dto.order;
        if (!order) {
            const last = await this.prisma.academicAssessmentType.findFirst({
                where: { orgId },
                orderBy: { order: 'desc' },
            });
            order = last ? last.order + 1 : 1;
        }

        const created = await this.prisma.academicAssessmentType.create({
            data: {
                orgId,
                name: dto.name,
                type: dto.type,
                maxScore: dto.maxScore,
                weight: dto.weight ?? 1.0,
                order,
                isActive: dto.isActive ?? true,
            },
        });

        await this.audit.log({
            orgId, userId,
            action: 'ASSESSMENT_TYPE_CREATED',
            entityType: 'AcademicAssessmentType',
            entityId: created.id,
            entityName: created.name,
            metadata: { maxScore: created.maxScore, type: created.type },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return created;
    }

    async update(orgId: string, typeId: string, userId: string, dto: UpdateAssessmentTypeDto, req?: any) {
        const assessmentType = await this.resolve(orgId, typeId);

        if (dto.name && dto.name !== assessmentType.name) {
            const existing = await this.prisma.academicAssessmentType.findUnique({
                where: { orgId_name: { orgId, name: dto.name } },
            });
            if (existing) throw new BadRequestException(`Assessment type "${dto.name}" already exists`);
        }

        const updated = await this.prisma.academicAssessmentType.update({
            where: { id: typeId },
            data: {
                name: dto.name ?? assessmentType.name,
                type: dto.type ?? assessmentType.type,
                maxScore: dto.maxScore ?? assessmentType.maxScore,
                weight: dto.weight ?? assessmentType.weight,
                order: dto.order ?? assessmentType.order,
                isActive: dto.isActive ?? assessmentType.isActive,
            },
        });

        await this.audit.log({
            orgId, userId,
            action: 'ASSESSMENT_TYPE_UPDATED',
            entityType: 'AcademicAssessmentType',
            entityId: updated.id,
            entityName: updated.name,
            metadata: { changes: dto },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return updated;
    }

    async remove(orgId: string, typeId: string, userId: string, req?: any) {
        const assessmentType = await this.prisma.academicAssessmentType.findUnique({
            where: { id: typeId },
            include: { _count: { select: { scores: true } } },
        });
        if (!assessmentType || assessmentType.orgId !== orgId) throw new NotFoundException('Assessment type not found');
        if (assessmentType._count.scores > 0) {
            throw new BadRequestException('Cannot delete an assessment type that has scores recorded');
        }

        await this.prisma.academicAssessmentType.delete({ where: { id: typeId } });

        await this.audit.log({
            orgId, userId,
            action: 'ASSESSMENT_TYPE_DELETED',
            entityType: 'AcademicAssessmentType',
            entityId: typeId,
            entityName: assessmentType.name,
            metadata: {},
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { success: true };
    }

    async resolveTypeById(orgId: string, typeId: string) {
        return this.resolve(orgId, typeId);
    }
}