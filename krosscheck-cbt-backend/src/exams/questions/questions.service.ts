import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class QuestionsService {
    constructor(
        private prisma: PrismaService,
        private audit: AuditLogsService,
    ) { }

    async list(orgId: string, query: any) {
        const where: any = {};
        if (orgId) where.orgId = orgId;
        if (query.search) {
            where.text = { contains: query.search, mode: 'insensitive' };
        }
        if (query.tags && query.tags.length) {
            where.tags = { hasSome: query.tags };
        }
        if (query.difficulty) where.difficulty = query.difficulty;

        const items = await this.prisma.question.findMany({
            where,
            orderBy: [{ createdAt: 'desc' }],
            take: query.take ?? 50,
            skip: query.skip ?? 0,
        });

        return { items, total: items.length };
    }

    async create(orgId: string, userId: string, dto: CreateQuestionDto, req?: any) {
        // basic validation: if MULTIPLE_CHOICE, options must exist and correctAnswer in keys
        if ((dto.type ?? 'MULTIPLE_CHOICE') === 'MULTIPLE_CHOICE') {
            if (!dto.options || Object.keys(dto.options).length < 2) {
                throw new BadRequestException('Multiple choice questions must provide at least 2 options');
            }
            // ensure correctAnswer present
            if (!dto.correctAnswer) throw new BadRequestException('correctAnswer required');
        }

        const created = await this.prisma.question.create({
            data: {
                orgId,
                text: dto.text,
                type: dto.type ?? 'MULTIPLE_CHOICE',
                options: dto.options as any,
                correctAnswer: dto.correctAnswer,
                explanation: dto.explanation ?? null,
                difficulty: dto.difficulty ?? null,
                tags: dto.tags ?? [],
                createdBy: userId,
                updatedBy: userId,
            },
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'QUESTION_CREATED',
            entityType: 'Question',
            entityId: created.id,
            entityName: created.text.slice(0, 80),
            metadata: { tags: created.tags },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return created;
    }

    async getOne(orgId: string, questionId: string) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId } });
        if (!q || (q.orgId && q.orgId !== orgId)) throw new NotFoundException('Question not found in this org');
        return q;
    }

    async update(orgId: string, questionId: string, userId: string, dto: UpdateQuestionDto, req?: any) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId } });
        if (!q || (q.orgId && q.orgId !== orgId)) {
            throw new NotFoundException('Question not found in this org');
        }

        // Build the update data
        const updateData: Prisma.QuestionUpdateInput = {
            text: dto.text ?? q.text,
            type: dto.type ?? q.type,
            correctAnswer: dto.correctAnswer ?? q.correctAnswer,
            explanation: dto.explanation ?? q.explanation,
            difficulty: dto.difficulty ?? q.difficulty,
            tags: dto.tags ?? q.tags,
            updatedBy: userId,
        };

        // Handle options separately - only update if explicitly provided
        if (dto.options !== undefined) {
            updateData.options = dto.options;
        }

        const updated = await this.prisma.question.update({
            where: { id: questionId },
            data: updateData,
        });

        await this.audit.log({
            orgId,
            userId,
            action: 'QUESTION_UPDATED',
            entityType: 'Question',
            entityId: updated.id,
            entityName: updated.text.slice(0, 80),
            metadata: { changes: dto },
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return updated;
    }

    async remove(orgId: string, questionId: string, userId: string, req?: any) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId }, include: { examQuestions: true } });
        if (!q || (q.orgId && q.orgId !== orgId)) throw new NotFoundException('Question not found in this org');

        // prevent deleting questions that are attached to exams (or make soft-delete)
        if (q.examQuestions && q.examQuestions.length > 0) {
            throw new BadRequestException('Cannot delete a question that is attached to exams');
        }

        const deleted = await this.prisma.question.delete({ where: { id: questionId } });

        await this.audit.log({
            orgId,
            userId,
            action: 'QUESTION_DELETED',
            entityType: 'Question',
            entityId: deleted.id,
            entityName: deleted.text.slice(0, 80),
            metadata: {},
            ipAddress: req?.ip,
            userAgent: req?.headers?.['user-agent'],
            notify: false,
            mail: false,
        });

        return { success: true };
    }
}
