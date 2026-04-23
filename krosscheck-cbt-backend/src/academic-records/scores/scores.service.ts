import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { UpsertScoreDto } from './dto/upsert-score.dto';
import { BulkUpsertScoresDto } from './dto/bulk-upsert-scores.dto';
import { QueryScoresDto } from './dto/query-scores.dto';

@Injectable()
export class ScoresService {
    constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

    // ─── Verify classSubject belongs to org ───────────────────────────────────────
    private async resolveClassSubject(orgId: string, classSubjectId: string) {
        const cs = await this.prisma.classSubject.findUnique({
            where: { id: classSubjectId },
            include: { class: { select: { orgId: true, name: true } }, subject: { select: { name: true } } },
        });
        if (!cs || cs.class.orgId !== orgId) throw new NotFoundException('Class-subject not found in this organization');
        return cs;
    }

    // ─── Verify term belongs to org ───────────────────────────────────────────────
    private async resolveTerm(orgId: string, termId: string) {
        const term = await this.prisma.academicTerm.findUnique({
            where: { id: termId },
            include: { session: { select: { orgId: true } } },
        });
        if (!term || term.session.orgId !== orgId) throw new NotFoundException('Term not found in this organization');
        return term;
    }

    // ─── List ─────────────────────────────────────────────────────────────────────
    async list(orgId: string, query: QueryScoresDto) {
        const where: any = {};

        if (query.termId) {
            await this.resolveTerm(orgId, query.termId);
            where.termId = query.termId;
        }
        if (query.classSubjectId) where.classSubjectId = query.classSubjectId;
        if (query.studentId) where.studentId = query.studentId;
        if (query.assessmentTypeId) where.assessmentTypeId = query.assessmentTypeId;
        if (query.isPublished !== undefined) where.isPublished = query.isPublished === 'true';

        const skip = query.skip ? Number(query.skip) : 0;
        const take = query.take ? Number(query.take) : 50;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.academicScore.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take,
                include: {
                    student: {
                        include: { user: { select: { id: true, firstName: true, lastName: true } } },
                    },
                    assessmentType: { select: { id: true, name: true, maxScore: true, type: true } },
                    classSubject: {
                        include: {
                            subject: { select: { id: true, name: true } },
                            class: { select: { id: true, name: true } },
                        },
                    },
                },
            }),
            this.prisma.academicScore.count({ where }),
        ]);

        return { items, total };
    }

    // ─── Score sheet (grid view for teacher entry) ────────────────────────────────
    async getScoreSheet(orgId: string, classSubjectId: string, termId: string) {
        const cs = await this.resolveClassSubject(orgId, classSubjectId);
        await this.resolveTerm(orgId, termId);

        // Get all assessment types for this org
        const assessmentTypes = await this.prisma.academicAssessmentType.findMany({
            where: { orgId, isActive: true },
            orderBy: { order: 'asc' },
        });

        // Get all enrolled students in this class for the term's session
        const term = await this.prisma.academicTerm.findUnique({ where: { id: termId } });
        const enrollments = await this.prisma.studentEnrollment.findMany({
            where: { classId: cs.classId, sessionId: term!.sessionId, status: 'ACTIVE' },
            include: {
                student: {
                    include: { user: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
                },
            },
            orderBy: { student: { studentCode: 'asc' } },
        });

        // Get existing scores for this class-subject + term
        const existingScores = await this.prisma.academicScore.findMany({
            where: {
                classSubjectId,
                termId,
                studentId: { in: enrollments.map((e) => e.studentId) },
            },
        });

        // Build score map: studentId → assessmentTypeId → score
        const scoreMap: Record<string, Record<string, any>> = {};
        for (const score of existingScores) {
            if (!scoreMap[score.studentId]) scoreMap[score.studentId] = {};
            scoreMap[score.studentId][score.assessmentTypeId] = score;
        }

        // Build the grid
        const rows = enrollments.map((enrollment) => ({
            student: {
                id: enrollment.student.id,
                studentCode: enrollment.student.studentCode,
                firstName: enrollment.student.user.firstName,
                lastName: enrollment.student.user.lastName,
                avatar: enrollment.student.user.avatar,
            },
            scores: assessmentTypes.map((at) => ({
                assessmentTypeId: at.id,
                assessmentTypeName: at.name,
                maxScore: at.maxScore,
                score: scoreMap[enrollment.studentId]?.[at.id]?.score ?? null,
                scoreId: scoreMap[enrollment.studentId]?.[at.id]?.id ?? null,
                isPublished: scoreMap[enrollment.studentId]?.[at.id]?.isPublished ?? false,
            })),
        }));

        return {
            classSubject: {
                id: cs.id,
                className: cs.class.name,
                subjectName: cs.subject.name,
                teacherId: cs.teacherId,
            },
            assessmentTypes,
            rows,
        };
    }

    // ─── Upsert single score ──────────────────────────────────────────────────────
    async upsert(orgId: string, userId: string, dto: UpsertScoreDto, req?: any) {
        const cs = await this.resolveClassSubject(orgId, dto.classSubjectId);
        await this.resolveTerm(orgId, dto.termId);

        const assessmentType = await this.prisma.academicAssessmentType.findUnique({
            where: { id: dto.assessmentTypeId },
        });
        if (!assessmentType || assessmentType.orgId !== orgId) {
            throw new NotFoundException('Assessment type not found');
        }

        // Validate score does not exceed max
        if (dto.score > assessmentType.maxScore) {
            throw new BadRequestException(
                `Score ${dto.score} exceeds max score of ${assessmentType.maxScore} for "${assessmentType.name}"`,
            );
        }

        const student = await this.prisma.studentProfile.findUnique({ where: { id: dto.studentId } });
        if (!student || student.orgId !== orgId) throw new NotFoundException('Student not found');

        // Check if existing score is published — block re-entry if so
        const existing = await this.prisma.academicScore.findUnique({
            where: {
                studentId_classSubjectId_assessmentTypeId_termId: {
                    studentId: dto.studentId,
                    classSubjectId: dto.classSubjectId,
                    assessmentTypeId: dto.assessmentTypeId,
                    termId: dto.termId,
                },
            },
        });

        if (existing?.isPublished) {
            throw new ForbiddenException('Cannot edit a published score. Unpublish first.');
        }

        const score = await this.prisma.academicScore.upsert({
            where: {
                studentId_classSubjectId_assessmentTypeId_termId: {
                    studentId: dto.studentId,
                    classSubjectId: dto.classSubjectId,
                    assessmentTypeId: dto.assessmentTypeId,
                    termId: dto.termId,
                },
            },
            create: {
                studentId: dto.studentId,
                classSubjectId: dto.classSubjectId,
                assessmentTypeId: dto.assessmentTypeId,
                termId: dto.termId,
                sessionId: (await this.prisma.academicTerm.findUnique({ where: { id: dto.termId } }))!.sessionId,
                score: dto.score,
                enteredBy: userId,
            },
            update: {
                score: dto.score,
                updatedBy: userId,
            },
        });

        await this.audit.log({
            orgId, userId,
            action: existing ? 'SCORE_UPDATED' : 'SCORE_CREATED',
            entityType: 'AcademicScore',
            entityId: score.id,
            entityName: `${dto.studentId} / ${assessmentType.name}`,
            metadata: { score: dto.score, maxScore: assessmentType.maxScore },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return score;
    }

    // ─── Bulk upsert ──────────────────────────────────────────────────────────────
    async bulkUpsert(orgId: string, userId: string, dto: BulkUpsertScoresDto, req?: any) {
        await this.resolveClassSubject(orgId, dto.classSubjectId);
        const term = await this.resolveTerm(orgId, dto.termId);

        const results: { success: boolean; studentId: string; assessmentTypeId: string; error?: string }[] = [];
        let savedCount = 0;

        for (const entry of dto.entries) {
            try {
                const assessmentType = await this.prisma.academicAssessmentType.findUnique({
                    where: { id: entry.assessmentTypeId },
                });
                if (!assessmentType || assessmentType.orgId !== orgId) throw new Error('Assessment type not found');
                if (entry.score > assessmentType.maxScore) {
                    throw new Error(`Score ${entry.score} exceeds max of ${assessmentType.maxScore}`);
                }

                const existing = await this.prisma.academicScore.findUnique({
                    where: {
                        studentId_classSubjectId_assessmentTypeId_termId: {
                            studentId: entry.studentId,
                            classSubjectId: dto.classSubjectId,
                            assessmentTypeId: entry.assessmentTypeId,
                            termId: dto.termId,
                        },
                    },
                });

                if (existing?.isPublished) throw new Error('Score is published — cannot update');

                await this.prisma.academicScore.upsert({
                    where: {
                        studentId_classSubjectId_assessmentTypeId_termId: {
                            studentId: entry.studentId,
                            classSubjectId: dto.classSubjectId,
                            assessmentTypeId: entry.assessmentTypeId,
                            termId: dto.termId,
                        },
                    },
                    create: {
                        studentId: entry.studentId,
                        classSubjectId: dto.classSubjectId,
                        assessmentTypeId: entry.assessmentTypeId,
                        termId: dto.termId,
                        sessionId: term.sessionId,
                        score: entry.score,
                        enteredBy: userId,
                    },
                    update: { score: entry.score, updatedBy: userId },
                });

                results.push({ success: true, studentId: entry.studentId, assessmentTypeId: entry.assessmentTypeId });
                savedCount++;
            } catch (err: any) {
                results.push({ success: false, studentId: entry.studentId, assessmentTypeId: entry.assessmentTypeId, error: err.message });
            }
        }

        await this.audit.log({
            orgId, userId,
            action: 'SCORES_BULK_UPSERTED',
            entityType: 'AcademicScore',
            entityId: dto.classSubjectId,
            entityName: `${savedCount} scores saved`,
            metadata: { classSubjectId: dto.classSubjectId, termId: dto.termId, total: dto.entries.length, saved: savedCount },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { total: dto.entries.length, saved: savedCount, errors: results.filter((r) => !r.success) };
    }

    // ─── Publish single ───────────────────────────────────────────────────────────
    async publish(orgId: string, scoreId: string, userId: string, req?: any) {
        const score = await this.prisma.academicScore.findUnique({
            where: { id: scoreId },
            include: { classSubject: { include: { class: { select: { orgId: true } } } } },
        });
        if (!score || score.classSubject.class.orgId !== orgId) throw new NotFoundException('Score not found');
        if (score.isPublished) throw new BadRequestException('Score is already published');

        const updated = await this.prisma.academicScore.update({
            where: { id: scoreId },
            data: { isPublished: true, publishedAt: new Date() },
        });

        await this.audit.log({
            orgId, userId, action: 'SCORE_PUBLISHED',
            entityType: 'AcademicScore', entityId: scoreId, entityName: scoreId,
            metadata: {}, ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return updated;
    }

    // ─── Publish batch (entire class-subject-term) ────────────────────────────────
    async publishBatch(orgId: string, classSubjectId: string, termId: string, userId: string, req?: any) {
        await this.resolveClassSubject(orgId, classSubjectId);
        await this.resolveTerm(orgId, termId);

        const result = await this.prisma.academicScore.updateMany({
            where: { classSubjectId, termId, isPublished: false },
            data: { isPublished: true, publishedAt: new Date() },
        });

        await this.audit.log({
            orgId, userId, action: 'SCORES_BATCH_PUBLISHED',
            entityType: 'AcademicScore', entityId: classSubjectId,
            entityName: `${result.count} scores published`,
            metadata: { classSubjectId, termId, count: result.count },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { published: result.count };
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    async remove(orgId: string, scoreId: string, userId: string, req?: any) {
        const score = await this.prisma.academicScore.findUnique({
            where: { id: scoreId },
            include: { classSubject: { include: { class: { select: { orgId: true } } } } },
        });
        if (!score || score.classSubject.class.orgId !== orgId) throw new NotFoundException('Score not found');
        if (score.isPublished) throw new ForbiddenException('Cannot delete a published score');

        await this.prisma.academicScore.delete({ where: { id: scoreId } });

        await this.audit.log({
            orgId, userId, action: 'SCORE_DELETED',
            entityType: 'AcademicScore', entityId: scoreId, entityName: scoreId,
            metadata: {}, ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { success: true };
    }
}