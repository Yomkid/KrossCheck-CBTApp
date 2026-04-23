import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { QueryResultsDto } from './dto/query-results.dto';
import { UpdateResultRemarkDto } from './dto/update-result-remark.dto';
import { PublishSummaryDto } from './dto/publish-summary.dto';

// ─── Grade computation helper ─────────────────────────────────────────────────
function computeGrade(score: number): { grade: string; remark: string } {
    if (score >= 70) return { grade: 'A', remark: 'Excellent' };
    if (score >= 60) return { grade: 'B', remark: 'Very Good' };
    if (score >= 50) return { grade: 'C', remark: 'Good' };
    if (score >= 45) return { grade: 'D', remark: 'Pass' };
    if (score >= 40) return { grade: 'E', remark: 'Poor' };
    return { grade: 'F', remark: 'Fail' };
}

@Injectable()
export class ResultsService {
    constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

    // ─── Verify term belongs to org ───────────────────────────────────────────────
    private async resolveTerm(orgId: string, termId: string) {
        const term = await this.prisma.academicTerm.findUnique({
            where: { id: termId },
            include: { session: { select: { orgId: true, id: true } } },
        });
        if (!term || term.session.orgId !== orgId) throw new NotFoundException('Term not found in this organization');
        return term;
    }

    // ─── List results ─────────────────────────────────────────────────────────────
    async list(orgId: string, query: QueryResultsDto) {
        const where: any = {};
        if (query.termId) { await this.resolveTerm(orgId, query.termId); where.termId = query.termId; }
        if (query.studentId) where.studentId = query.studentId;
        if (query.classSubjectId) where.classSubjectId = query.classSubjectId;
        if (query.isPublished !== undefined) where.isPublished = query.isPublished === 'true';

        const skip = query.skip ? Number(query.skip) : 0;
        const take = query.take ? Number(query.take) : 50;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.academicResult.findMany({
                where,
                skip,
                take,
                orderBy: { totalScore: 'desc' },
                include: {
                    student: {
                        include: { user: { select: { id: true, firstName: true, lastName: true } } },
                    },
                    classSubject: {
                        include: {
                            subject: { select: { id: true, name: true } },
                            class: { select: { id: true, name: true } },
                        },
                    },
                },
            }),
            this.prisma.academicResult.count({ where }),
        ]);

        return { items, total };
    }

    // ─── Full student report card for a term ──────────────────────────────────────
    async getStudentReport(orgId: string, studentId: string, termId: string) {
        const term = await this.resolveTerm(orgId, termId);

        const student = await this.prisma.studentProfile.findUnique({
            where: { id: studentId },
            include: {
                user: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
                currentClass: { select: { id: true, name: true, section: true } },
            },
        });
        if (!student || student.orgId !== orgId) throw new NotFoundException('Student not found');

        const results = await this.prisma.academicResult.findMany({
            where: { studentId, termId },
            include: {
                classSubject: {
                    include: { subject: { select: { id: true, name: true, code: true } } },
                },
            },
            orderBy: { classSubject: { subject: { name: 'asc' } } },
        });

        const summary = await this.prisma.resultSummary.findUnique({
            where: { studentId_termId: { studentId, termId } },
        });

        // Get raw scores for each result
        const scores = await this.prisma.academicScore.findMany({
            where: { studentId, termId },
            include: { assessmentType: { select: { id: true, name: true, maxScore: true, order: true } } },
            orderBy: { assessmentType: { order: 'asc' } },
        });

        // Group scores by classSubjectId
        const scoresMap: Record<string, typeof scores> = {};
        for (const score of scores) {
            if (!scoresMap[score.classSubjectId]) scoresMap[score.classSubjectId] = [];
            scoresMap[score.classSubjectId].push(score);
        }

        return {
            student,
            term: {
                id: term.id,
                name: term.name,
                session: { id: term.session.id },
            },
            summary,
            results: results.map((r) => ({
                ...r,
                scores: scoresMap[r.classSubjectId] ?? [],
            })),
        };
    }

    // ─── Compute results for one class-subject-term ───────────────────────────────
    async compute(orgId: string, classSubjectId: string, termId: string, userId: string, req?: any) {
        await this.resolveTerm(orgId, termId);

        const cs = await this.prisma.classSubject.findUnique({
            where: { id: classSubjectId },
            include: { class: { select: { orgId: true } } },
        });
        if (!cs || cs.class.orgId !== orgId) throw new NotFoundException('Class-subject not found');

        // Get all assessment types for this org to know the max exam score
        const assessmentTypes = await this.prisma.academicAssessmentType.findMany({
            where: { orgId, isActive: true },
        });

        const examType = assessmentTypes.find((at) => at.type === 'exam');
        const caTypes = assessmentTypes.filter((at) => at.type !== 'exam');
        const totalMaxScore = assessmentTypes.reduce((sum, at) => sum + at.maxScore, 0);

        // Get all scores for this class-subject + term
        const allScores = await this.prisma.academicScore.findMany({
            where: { classSubjectId, termId },
            include: { assessmentType: true },
        });

        // Group by student
        const byStudent: Record<string, typeof allScores> = {};
        for (const score of allScores) {
            if (!byStudent[score.studentId]) byStudent[score.studentId] = [];
            byStudent[score.studentId].push(score);
        }

        const studentIds = Object.keys(byStudent);
        const computedResults: {
            studentId: string;
            caTotal: number;
            examScore: number;
            totalScore: number;
            percentage: number;
            grade: string;
            remark: string;
        }[] = [];

        for (const studentId of studentIds) {
            const studentScores = byStudent[studentId];

            const caTotal = studentScores
                .filter((s) => s.assessmentType.type !== 'exam')
                .reduce((sum, s) => sum + s.score, 0);

            const examScore = studentScores
                .find((s) => s.assessmentType.type === 'exam')?.score ?? 0;

            const totalScore = caTotal + examScore;
            const percentage = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
            const { grade, remark } = computeGrade(percentage);

            computedResults.push({ studentId, caTotal, examScore, totalScore, percentage, grade, remark });
        }

        // Rank by total score
        computedResults.sort((a, b) => b.totalScore - a.totalScore);
        const ranked = computedResults.map((r, idx) => ({ ...r, position: idx + 1 }));

        // Upsert all results in a transaction
        await this.prisma.$transaction(
            ranked.map((r) =>
                this.prisma.academicResult.upsert({
                    where: { studentId_classSubjectId_termId: { studentId: r.studentId, classSubjectId, termId } },
                    create: {
                        studentId: r.studentId,
                        classSubjectId,
                        sessionId: (allScores[0]?.sessionId ?? ''),
                        termId,
                        caTotal: r.caTotal,
                        examScore: r.examScore,
                        totalScore: r.totalScore,
                        percentage: Math.round(r.percentage * 100) / 100,
                        grade: r.grade,
                        remark: r.remark,
                        position: r.position,
                    },
                    update: {
                        caTotal: r.caTotal,
                        examScore: r.examScore,
                        totalScore: r.totalScore,
                        percentage: Math.round(r.percentage * 100) / 100,
                        grade: r.grade,
                        remark: r.remark,
                        position: r.position,
                    },
                }),
            ),
        );

        await this.audit.log({
            orgId, userId, action: 'RESULTS_COMPUTED',
            entityType: 'AcademicResult', entityId: classSubjectId,
            entityName: `${ranked.length} results computed`,
            metadata: { classSubjectId, termId, studentCount: ranked.length },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { computed: ranked.length, results: ranked };
    }

    // ─── Compute all subjects in a class for a term ───────────────────────────────
    async computeClass(orgId: string, classId: string, termId: string, userId: string, req?: any) {
        await this.resolveTerm(orgId, termId);

        const classSubjects = await this.prisma.classSubject.findMany({
            where: { classId, isActive: true },
            include: { class: { select: { orgId: true } } },
        });

        if (!classSubjects.length) throw new BadRequestException('No active subjects found for this class');
        if (classSubjects[0].class.orgId !== orgId) throw new NotFoundException('Class not found in this organization');

        const results: { classSubjectId: string; computed: number; error?: string }[] = [];

        for (const cs of classSubjects) {
            try {
                const result = await this.compute(orgId, cs.id, termId, userId, req);
                results.push({ classSubjectId: cs.id, computed: result.computed });
            } catch (err: any) {
                results.push({ classSubjectId: cs.id, computed: 0, error: err.message });
            }
        }

        return { subjects: results };
    }

    // ─── Update result remark ─────────────────────────────────────────────────────
    async updateRemark(orgId: string, resultId: string, userId: string, dto: UpdateResultRemarkDto, req?: any) {
        const result = await this.prisma.academicResult.findUnique({
            where: { id: resultId },
            include: { classSubject: { include: { class: { select: { orgId: true } } } } },
        });
        if (!result || result.classSubject.class.orgId !== orgId) throw new NotFoundException('Result not found');
        if (result.isPublished) throw new BadRequestException('Cannot update remark on a published result');

        const updated = await this.prisma.academicResult.update({
            where: { id: resultId },
            data: { remark: dto.remark },
        });

        return updated;
    }

    // ─── Generate summaries ───────────────────────────────────────────────────────
    async generateSummaries(orgId: string, classId: string, termId: string, userId: string, req?: any) {
        const term = await this.resolveTerm(orgId, termId);

        // Get all active enrollments in this class for the session
        const enrollments = await this.prisma.studentEnrollment.findMany({
            where: { classId, sessionId: term.session.id, status: 'ACTIVE' },
            select: { studentId: true },
        });

        if (!enrollments.length) throw new BadRequestException('No active enrollments found');

        const classSize = enrollments.length;
        const generated: string[] = [];

        for (const { studentId } of enrollments) {
            const studentResults = await this.prisma.academicResult.findMany({
                where: { studentId, termId },
            });

            const totalSubjects = studentResults.length;
            const totalScore = studentResults.reduce((sum, r) => sum + r.totalScore, 0);
            const average = totalSubjects > 0 ? totalScore / totalSubjects : 0;

            // Position in class by average
            const allAverages = await this.prisma.academicResult.groupBy({
                by: ['studentId'],
                where: { termId, classSubject: { classId } },
                _avg: { totalScore: true },
                orderBy: { _avg: { totalScore: 'desc' } },
            });

            const positionInClass = allAverages.findIndex((a) => a.studentId === studentId) + 1;
            const { grade } = computeGrade(average);

            await this.prisma.resultSummary.upsert({
                where: { studentId_termId: { studentId, termId } },
                create: {
                    studentId,
                    sessionId: term.session.id,
                    termId,
                    totalSubjects,
                    totalScore,
                    average: Math.round(average * 100) / 100,
                    positionInClass,
                    classSize,
                    grade,
                    status: 'DRAFT',
                },
                update: {
                    totalSubjects,
                    totalScore,
                    average: Math.round(average * 100) / 100,
                    positionInClass,
                    classSize,
                    grade,
                },
            });

            generated.push(studentId);
        }

        await this.audit.log({
            orgId, userId, action: 'RESULT_SUMMARIES_GENERATED',
            entityType: 'ResultSummary', entityId: classId,
            entityName: `${generated.length} summaries`,
            metadata: { classId, termId, count: generated.length },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { generated: generated.length };
    }

    // ─── Update summary remarks ───────────────────────────────────────────────────
    async updateSummaryRemarks(
        orgId: string,
        summaryId: string,
        userId: string,
        dto: { teacherRemark?: string; principalRemark?: string },
        req?: any,
    ) {
        const summary = await this.prisma.resultSummary.findUnique({
            where: { id: summaryId },
            include: { term: { include: { session: { select: { orgId: true } } } } },
        });
        if (!summary || summary.term.session.orgId !== orgId) throw new NotFoundException('Summary not found');
        if (summary.status === 'PUBLISHED') throw new BadRequestException('Cannot edit a published summary');

        return this.prisma.resultSummary.update({
            where: { id: summaryId },
            data: {
                teacherRemark: dto.teacherRemark ?? summary.teacherRemark,
                principalRemark: dto.principalRemark ?? summary.principalRemark,
            },
        });
    }

    // ─── Publish summaries ────────────────────────────────────────────────────────
    async publishSummaries(orgId: string, dto: PublishSummaryDto, userId: string, req?: any) {
        await this.resolveTerm(orgId, dto.termId);

        // Get all DRAFT summaries for students in this class-term
        const enrollments = await this.prisma.studentEnrollment.findMany({
            where: {
                classId: dto.classId,
                term: { session: { orgId } },
                status: 'ACTIVE',
            },
            select: { studentId: true },
        });

        const studentIds = enrollments.map((e) => e.studentId);

        const result = await this.prisma.resultSummary.updateMany({
            where: {
                studentId: { in: studentIds },
                termId: dto.termId,
                status: { in: ['DRAFT', 'APPROVED'] },
            },
            data: {
                status: 'PUBLISHED',
                publishedBy: userId,
                publishedAt: new Date(),
                approvedBy: userId,
                approvedAt: new Date(),
            },
        });

        // Also publish all AcademicResult records for these students in this term
        await this.prisma.academicResult.updateMany({
            where: { studentId: { in: studentIds }, termId: dto.termId, isPublished: false },
            data: { isPublished: true, publishedAt: new Date(), publishedBy: userId },
        });

        await this.audit.log({
            orgId, userId, action: 'RESULTS_PUBLISHED',
            entityType: 'ResultSummary', entityId: dto.classId,
            entityName: `${result.count} report cards published`,
            metadata: { classId: dto.classId, termId: dto.termId, count: result.count },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return { published: result.count };
    }

    // ─── Get student summary ──────────────────────────────────────────────────────
    async getStudentSummary(orgId: string, studentId: string, termId: string) {
        await this.resolveTerm(orgId, termId);

        const summary = await this.prisma.resultSummary.findUnique({
            where: { studentId_termId: { studentId, termId } },
            include: {
                student: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                        currentClass: { select: { id: true, name: true, section: true } },
                    },
                },
                term: { select: { id: true, name: true, session: { select: { id: true, name: true } } } },
            },
        });

        if (!summary) throw new NotFoundException('No result summary found for this student and term');
        return summary;
    }
}