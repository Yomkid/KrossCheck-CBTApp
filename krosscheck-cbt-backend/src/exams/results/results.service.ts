import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { ResultSummaryDto } from './dto/result-summary.dto';
import { OrgResultSummaryDto } from './dto/org-result-summary.dto';
import * as PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class ResultsService {
    constructor(private prisma: PrismaService, private audit: AuditLogsService) { }

    // ─── Attempt completion ───────────────────────────────────────────────────

    async completeAttempt(orgId: string, examId: string, attemptId: string, userId: string, req?: any) {
        const attempt = await this.prisma.examAttempt.findUnique({
            where: { id: attemptId },
            include: {
                answers: { include: { question: true } },
                exam: { include: { questions: { include: { question: true } } } }
            },
        });

        if (!attempt || attempt.examId !== examId || attempt.exam.orgId !== orgId) {
            throw new NotFoundException('Attempt not found');
        }
        if (attempt.userId !== userId) throw new BadRequestException('You do not own this attempt');
        if (attempt.status !== 'IN_PROGRESS') throw new BadRequestException('Attempt not in progress');

        return this._scoreAndSave(attempt, userId, orgId, 'ATTEMPT_COMPLETED', req);
    }

    async completePublicAttempt(examId: string, attemptId: string, userId: string, req?: any) {
        const attempt = await this.prisma.examAttempt.findUnique({
            where: { id: attemptId },
            include: {
                answers: { include: { question: true } },
                exam: { include: { questions: { include: { question: true } } } }
            },
        });

        if (!attempt) throw new NotFoundException('Attempt not found');
        if (attempt.userId !== userId) throw new BadRequestException('You do not own this attempt');
        if (attempt.examId !== examId) throw new BadRequestException('Attempt does not belong to this exam');
        if (!attempt.exam.isPublic) throw new BadRequestException('This exam is not public');
        if (attempt.exam.status !== 'PUBLISHED') throw new BadRequestException('Exam is not published');
        if (attempt.status !== 'IN_PROGRESS') throw new BadRequestException('Attempt not in progress');

        return this._scoreAndSave(attempt, userId, attempt.exam.orgId, 'ATTEMPT_COMPLETED_PUBLIC', req);
    }

    /**
     * Shared scoring logic — used by both org and public attempts.
     *
     * Randomisation-aware: if attempt.metadata.assignedQuestionIds is set
     * (written by AttemptsService.startAttempt), scoring is calculated only
     * against those questions' points — not the entire exam question bank.
     *
     * Legacy attempts (no metadata) fall back to the original behaviour:
     * totalPoints = sum of points for every question the user actually answered.
     */
    private async _scoreAndSave(attempt: any, userId: string, orgId: string, action: string, req?: any) {
        const exam        = attempt.exam;
        const allExamQs   = exam.questions as any[];   // full ExamQuestion join rows
        const answers     = attempt.answers as any[];

        // ── Determine the scoring pool ────────────────────────────────────────
        //
        // If the attempt has assignedQuestionIds in metadata, score ONLY against
        // those questions.  This is the pool that was shown to the user.
        //
        // Legacy attempts (before randomisation) have no metadata →
        // fall back to all exam questions (no regression).
        //
        const meta: any       = attempt.metadata ?? {};
        const assignedIds: string[] | undefined = meta?.assignedQuestionIds;

        const scoringPool: any[] = (assignedIds && assignedIds.length > 0)
            ? allExamQs.filter((eq) => assignedIds.includes(eq.questionId))
            : allExamQs;

        // ── Build points map for the scoring pool only ────────────────────────
        const pointsMap: Record<string, number> = {};
        scoringPool.forEach((eq) => { pointsMap[eq.questionId] = eq.points ?? 1; });

        // ── Total possible points = sum of scoring pool ───────────────────────
        const totalPoints = scoringPool.reduce(
            (sum, eq) => sum + (eq.points ?? 1), 0
        ) || 1;  // guard against empty pool

        // ── Earned points = correct answers within the scoring pool ───────────
        let earnedPoints = 0;
        for (const answer of answers) {
            // Ignore answers for questions outside the assigned pool
            if (pointsMap[answer.questionId] === undefined) continue;
            if (answer.isCorrect) earnedPoints += pointsMap[answer.questionId];
        }

        const percentage = (earnedPoints / totalPoints) * 100;
        const passed     = typeof exam.passingScore === 'number'
            ? percentage >= exam.passingScore
            : false;

        const scoringMeta = {
            earnedPoints,
            totalPoints,
            totalAssigned:  scoringPool.length,
            totalInBank:    allExamQs.length,
            wasRandomised:  allExamQs.length > scoringPool.length,
            questionLimit:  meta?.questionLimit ?? null,
        };

        const result = await this.prisma.$transaction(async (tx) => {
            const created = await tx.examResult.create({
                data: {
                    attemptId:  attempt.id,
                    examId:     exam.id,
                    score:      earnedPoints,
                    percentage,
                    passed,
                    // Store scoring context in result.metadata so it's self-explanatory
                    metadata:   scoringMeta,
                },
            });
            await tx.examAttempt.update({
                where: { id: attempt.id },
                data:  { status: 'COMPLETED', completedAt: new Date() },
            });
            return created;
        });

        await this.audit.log({
            orgId, userId, action,
            entityType: 'ExamResult', entityId: result.id, entityName: exam.title,
            metadata: {
                score:          result.score,
                percentage:     result.percentage,
                passed:         result.passed,
                correctAnswers: answers.filter((a: any) => a.isCorrect).length,
                totalAnswers:   answers.length,
                ...scoringMeta,
            },
            ipAddress: req?.ip, userAgent: req?.headers?.['user-agent'],
            notify: false, mail: false,
        });

        return result;
    }

    // ─── Read single result ────────────────────────────────────────────────────

    async getResult(orgId: string, examId: string, resultId: string) {
        const res = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        exam: { include: { questions: { include: { question: true } } } },
                        answers: { include: { question: true } }
                    }
                }
            },
        });

        if (!res || res.examId !== examId) throw new NotFoundException('Result not found');
        if (res.attempt?.exam.orgId !== orgId) throw new NotFoundException('Result not found');
        return res;
    }

    async getPublicResult(examId: string, resultId: string) {
        const res = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        exam: { include: { questions: { include: { question: true } } } },
                        answers: { include: { question: true } }
                    }
                }
            },
        });

        if (!res || res.examId !== examId) throw new NotFoundException('Result not found');
        if (!res.attempt.exam.isPublic) throw new BadRequestException('This exam is not public');
        return res;
    }

    // ─── List results ──────────────────────────────────────────────────────────

    async listExamResults(orgId: string, examId: string) {
        const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
        if (!exam || exam.orgId !== orgId) throw new NotFoundException('Exam not found');

        return this.prisma.examResult.findMany({
            where: { examId },
            include: {
                attempt: {
                    include: {
                        user: true,
                        answers: { include: { question: true } }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async listPublicExamResults(examId: string) {
        const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
        if (!exam) throw new NotFoundException('Exam not found');
        if (!exam.isPublic) throw new BadRequestException('This exam is not public');

        return this.prisma.examResult.findMany({
            where: { examId },
            include: {
                attempt: {
                    include: {
                        user: true,
                        answers: { include: { question: true } }
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    // ─── Breakdown ─────────────────────────────────────────────────────────────

    async getResultBreakdown(orgId: string, examId: string, resultId: string) {
        const result = await this.getResult(orgId, examId, resultId);
        const answers = result.attempt.answers;
        const correctCount = answers.filter((a: any) => a.isCorrect).length;
        const totalPossiblePoints = result.attempt.exam.questions.reduce(
            (sum: number, eq: any) => sum + (eq.points ?? 1), 0
        );

        return {
            ...result,
            breakdown: {
                totalQuestions: answers.length,
                correctAnswers: correctCount,
                incorrectAnswers: answers.length - correctCount,
                accuracy: answers.length > 0 ? (correctCount / answers.length) * 100 : 0,
                scoreDetails: { earned: result.score, total: totalPossiblePoints }
            }
        };
    }

    // ─── My Results (user-scoped, no org required) ────────────────────────────

    /** All results for the logged-in user */
    async getUserResults(userId: string) {
        return this.prisma.examResult.findMany({
            where: { attempt: { userId } },
            orderBy: { createdAt: 'desc' },
            include: {
                attempt: {
                    include: { exam: true }
                }
            },
        });
    }

    /**
     * Most recent N results — used by the dashboard widget.
     * Returns simplified shape with examTitle.
     */
    async getMyRecentResults(userId: string, limit = 5) {
        const results = await this.prisma.examResult.findMany({
            where: { attempt: { userId } },
            orderBy: { createdAt: 'desc' },
            take: limit,
            include: {
                attempt: {
                    include: { exam: true }
                }
            },
        });

        return results.map((r) => ({
            id:          r.id,
            examId:      r.examId,
            examTitle:   r.attempt.exam.title,
            score:       r.score,
            percentage:  r.percentage,
            passed:      r.passed,
            completedAt: r.createdAt,
        }));
    }

    /**
     * Summary analytics for the dashboard metrics panel.
     * Field names match what MetricsPanel expects:
     *   totalExams, passedExams (NOT totalAttempts/passedCount)
     */
    async getUserResultsSummary(userId: string): Promise<ResultSummaryDto> {
        const results = await this.prisma.examResult.findMany({
            where: { attempt: { userId } },
            include: { attempt: { include: { exam: true } } },
            orderBy: { createdAt: 'desc' },
        });

        if (!results.length) {
            return {
                totalExams:   0,
                passedExams:  0,
                failedExams:  0,
                averageScore: 0,
                passRate:     0,
                // Legacy compat aliases (keep for any old consumers)
                totalAttempts: 0,
                passedCount:   0,
                exams:         [],
            };
        }

        const totalExams  = results.length;
        const passedExams = results.filter((r) => r.passed).length;
        const failedExams = totalExams - passedExams;
        const totalScore  = results.reduce((sum, r) => sum + (r.percentage ?? 0), 0);
        const passRate    = (passedExams / totalExams) * 100;

        const exams = results.map((r) => ({
            examId:    r.attempt.exam.id,
            examTitle: r.attempt.exam.title,
            score:     r.percentage ?? 0,
            passed:    r.passed,
            date:      r.createdAt,
        }));

        return {
            totalExams,
            passedExams,
            failedExams,
            averageScore:  parseFloat((totalScore / totalExams).toFixed(2)),
            passRate:      parseFloat(passRate.toFixed(2)),
            // Legacy compat aliases
            totalAttempts: totalExams,
            passedCount:   passedExams,
            exams,
        };
    }

    // ─── Org analytics ────────────────────────────────────────────────────────

    async getOrgResultsSummary(orgId: string): Promise<OrgResultSummaryDto> {
        const results = await this.prisma.examResult.findMany({
            where: { attempt: { exam: { orgId } } },
            include: {
                attempt: {
                    include: {
                        exam: true,
                        user: { select: { id: true, lastName: true, firstName: true, email: true } },
                    },
                },
            },
        });

        if (!results.length) {
            return { totalExams: 0, totalAttempts: 0, averageScore: 0, passRate: 0, examBreakdown: [], topPerformers: [] };
        }

        const totalAttempts = results.length;
        const totalScore    = results.reduce((sum, r) => sum + (r.percentage ?? 0), 0);
        const passedCount   = results.filter((r) => r.passed).length;
        const passRate      = (passedCount / totalAttempts) * 100;

        const examMap = new Map<string, { title: string; scores: number[]; passes: number }>();
        for (const r of results) {
            const examId = r.attempt.exam.id;
            const entry  = examMap.get(examId) || { title: r.attempt.exam.title, scores: [], passes: 0 };
            entry.scores.push(r.percentage ?? 0);
            if (r.passed) entry.passes++;
            examMap.set(examId, entry);
        }

        const examBreakdown = Array.from(examMap.entries()).map(([examId, data]) => {
            const total = data.scores.length;
            const avg   = data.scores.reduce((a, b) => a + b, 0) / total;
            return {
                examId, examTitle: data.title,
                averageScore:  parseFloat(avg.toFixed(2)),
                passRate:      parseFloat(((data.passes / total) * 100).toFixed(2)),
                totalAttempts: total,
            };
        });

        const userMap = new Map<string, { name: string; scores: number[] }>();
        for (const r of results) {
            const userId = r.attempt.user.id;
            const name   = `${r.attempt.user.firstName} ${r.attempt.user.lastName}`;
            const entry  = userMap.get(userId) || { name, scores: [] };
            entry.scores.push(r.percentage ?? 0);
            userMap.set(userId, entry);
        }

        const topPerformers = Array.from(userMap.entries())
            .map(([userId, data]) => ({
                userId, fullName: data.name,
                averageScore:  parseFloat((data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(2)),
                totalAttempts: data.scores.length,
            }))
            .sort((a, b) => b.averageScore - a.averageScore)
            .slice(0, 5);

        return {
            totalExams: examMap.size,
            totalAttempts,
            averageScore: parseFloat((totalScore / totalAttempts).toFixed(2)),
            passRate:     parseFloat(passRate.toFixed(2)),
            examBreakdown,
            topPerformers,
        };
    }

    // ─── PDF Result Report ────────────────────────────────────────────────────

    /**
     * Generate a professional A4 portrait PDF result report for a single exam result.
     * Includes: platform logo, org logo/name (if set), exam title, score, pass/fail,
     * doughnut chart (drawn as SVG-in-PDF), and question breakdown table.
     */
    async generateResultPdf(resultId: string, userId: string): Promise<Buffer> {
        // Load full result with exam, org, answers
        const result = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, email: true } },
                        exam: {
                            include: {
                                org: { select: { id: true, name: true, logo: true } },
                                questions: {
                                    include: { question: true },
                                    orderBy: { order: 'asc' },
                                }
                            }
                        },
                        answers: {
                            include: { question: true },
                            orderBy: { createdAt: 'asc' },
                        }
                    }
                }
            },
        });

        if (!result) throw new NotFoundException('Result not found');
        if (result.attempt.userId !== userId) throw new BadRequestException('Access denied');

        return this._buildResultPdf(result);
    }

    /** Single result for the logged-in user — verifies ownership */
    async getUserResultById(resultId: string, userId: string) {
        const result = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, email: true } },
                        exam: {
                            include: {
                                org: { select: { id: true, name: true, logo: true } },
                                questions: { include: { question: true }, orderBy: { order: 'asc' } },
                            }
                        },
                        answers: { include: { question: true }, orderBy: { createdAt: 'asc' } },
                    }
                }
            },
        });

        if (!result) throw new NotFoundException('Result not found');
        if (result.attempt.userId !== userId) throw new BadRequestException('Access denied');
        return result;
    }

    /** Admin / org version — no userId check */
    async generateResultPdfAdmin(orgId: string, examId: string, resultId: string): Promise<Buffer> {
        const result = await this.prisma.examResult.findUnique({
            where: { id: resultId },
            include: {
                attempt: {
                    include: {
                        user: { select: { id: true, firstName: true, lastName: true, email: true } },
                        exam: {
                            include: {
                                org: { select: { id: true, name: true, logo: true } },
                                questions: {
                                    include: { question: true },
                                    orderBy: { order: 'asc' },
                                }
                            }
                        },
                        answers: {
                            include: { question: true },
                            orderBy: { createdAt: 'asc' },
                        }
                    }
                }
            },
        });

        if (!result || result.examId !== examId) throw new NotFoundException('Result not found');
        if (result.attempt.exam.orgId !== orgId) throw new NotFoundException('Result not found');

        return this._buildResultPdf(result);
    }

    private async _buildResultPdf(result: any): Promise<Buffer> {
        return new Promise(async (resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size:    'A4',
                    layout:  'portrait',
                    margins: { top: 0, bottom: 0, left: 0, right: 0 },
                    bufferPages: true,
                });

                const chunks: Buffer[] = [];
                doc.on('data', (chunk) => chunks.push(chunk));
                doc.on('end',  () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                await this._drawResultPage(doc, result);

                doc.end();
            } catch (err) {
                reject(err);
            }
        });
    }

    private async _drawResultPage(doc: any, result: any) {
        const W = doc.page.width;   // 595.28
        const H = doc.page.height;  // 841.89
        const M = 40;               // margin
        const CONTENT_W = W - M * 2;

        const exam     = result.attempt.exam;
        const org      = exam.org;
        const user     = result.attempt.user;
        const answers  = result.attempt.answers as any[];
        const pct      = result.percentage ?? 0;
        const passed   = result.passed;

        // ── Brand colours ────────────────────────────────────────────────────
        const BRAND_PRIMARY  = '#1E3A5F';
        const BRAND_ACCENT   = '#3B82F6';
        const PASS_GREEN     = '#16A34A';
        const FAIL_RED       = '#DC2626';
        const LIGHT_BG       = '#F8FAFC';
        const BORDER_COLOUR  = '#E2E8F0';
        const TEXT_DARK      = '#1E293B';
        const TEXT_MID       = '#475569';
        const TEXT_LIGHT     = '#94A3B8';

        // ── Header strip ─────────────────────────────────────────────────────
        doc.rect(0, 0, W, 72).fill(BRAND_PRIMARY);

        // Platform logo (left)
        const logoPath = path.join(process.cwd(), 'public', 'assets', 'krosscheck-logo.png');
        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, M, 18, { height: 36 });
        } else {
            doc.fontSize(18).font('Helvetica-Bold').fillColor('#FFFFFF')
               .text('KrossCheck', M, 24);
        }

        // Org name + logo (right) — only if org exists and is NOT the system org
        if (org && org.name) {
            const orgLogoPath = org.logo
                ? path.join(process.cwd(), 'public', org.logo)
                : null;

            if (orgLogoPath && fs.existsSync(orgLogoPath)) {
                doc.image(orgLogoPath, W - M - 80, 14, { height: 44 });
            }

            doc.fontSize(10).font('Helvetica').fillColor('#CBD5E1')
               .text(org.name, W - M - 160, 28, { width: 150, align: 'right' });
        }

        // ── Sub-header: "Exam Result Report" ─────────────────────────────────
        doc.rect(0, 72, W, 32).fill('#F1F5F9');
        doc.fontSize(11).font('Helvetica').fillColor(TEXT_MID)
           .text('Exam Result Report', M, 82);
        doc.fontSize(9).fillColor(TEXT_LIGHT)
           .text(new Date(result.createdAt).toLocaleDateString('en-NG', {
               weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
           }), 0, 83, { width: W - M, align: 'right' });

        let y = 120; // current Y cursor

        // ── Candidate + exam info card ────────────────────────────────────────
        const infoBoxH = 76;
        doc.roundedRect(M, y, CONTENT_W, infoBoxH, 6)
           .fillAndStroke('#FFFFFF', BORDER_COLOUR);

        const col1 = M + 16;
        const col2 = M + CONTENT_W / 2 + 8;

        // Left column
        this._label(doc, col1, y + 14, 'Candidate', TEXT_LIGHT);
        this._value(doc, col1, y + 26, `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email, TEXT_DARK);

        this._label(doc, col1, y + 46, 'Email', TEXT_LIGHT);
        this._value(doc, col1, y + 58, user.email, TEXT_MID);

        // Right column
        this._label(doc, col2, y + 14, 'Exam', TEXT_LIGHT);
        this._value(doc, col2, y + 26, exam.title, TEXT_DARK);

        this._label(doc, col2, y + 46, 'Result ID', TEXT_LIGHT);
        this._value(doc, col2, y + 58, result.id.slice(0, 16) + '...', TEXT_MID);

        y += infoBoxH + 20;

        // ── Score section: doughnut + stats side by side ──────────────────────
        const scoreBoxH = 160;
        doc.roundedRect(M, y, CONTENT_W, scoreBoxH, 6)
           .fillAndStroke(LIGHT_BG, BORDER_COLOUR);

        // Doughnut (SVG drawn with arc paths in PDF)
        const donutCX = M + 110;
        const donutCY = y + scoreBoxH / 2;
        const donutR  = 56;
        const donutW  = 18;
        this._drawDonut(doc, donutCX, donutCY, donutR, donutW, pct, passed ? PASS_GREEN : FAIL_RED, '#E2E8F0');

        // Percentage label inside donut
        doc.fontSize(22).font('Helvetica-Bold')
           .fillColor(passed ? PASS_GREEN : FAIL_RED)
           .text(`${pct.toFixed(1)}%`, donutCX - 35, donutCY - 14, { width: 70, align: 'center' });
        doc.fontSize(8).font('Helvetica').fillColor(TEXT_LIGHT)
           .text('Score', donutCX - 35, donutCY + 10, { width: 70, align: 'center' });

        // Pass/Fail badge
        const badgeX    = donutCX - 28;
        const badgeY    = donutCY + 28;
        const badgeColour = passed ? PASS_GREEN : FAIL_RED;
        doc.roundedRect(badgeX, badgeY, 56, 18, 9).fill(badgeColour);
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#FFFFFF')
           .text(passed ? 'PASSED' : 'FAILED', badgeX, badgeY + 4, { width: 56, align: 'center' });

        // Stats on the right side of the donut
        const statsX = M + 200;
        const totalQ = exam.questions.length;
        const correct   = answers.filter((a: any) => a.isCorrect).length;
        const incorrect = answers.length - correct;
        const unanswered = totalQ - answers.length;

        const stats = [
            { label: 'Total Questions', value: String(totalQ),          colour: BRAND_ACCENT },
            { label: 'Correct',         value: String(correct),         colour: PASS_GREEN  },
            { label: 'Incorrect',       value: String(incorrect),       colour: FAIL_RED    },
            { label: 'Unanswered',      value: String(unanswered),      colour: '#F59E0B'   },
            { label: 'Passing Score',   value: exam.passingScore != null ? `${exam.passingScore}%` : 'N/A', colour: TEXT_MID },
            { label: 'Raw Score',       value: `${result.score ?? 0} pts`, colour: TEXT_MID },
        ];

        const statColW = (CONTENT_W - 200 - 16) / 3;
        stats.forEach((s, i) => {
            const col  = i % 3;
            const row  = Math.floor(i / 3);
            const sx   = statsX + col * statColW;
            const sy   = y + 24 + row * 62;

            doc.roundedRect(sx, sy, statColW - 8, 50, 4)
               .fillAndStroke('#FFFFFF', BORDER_COLOUR);

            doc.fontSize(18).font('Helvetica-Bold').fillColor(s.colour)
               .text(s.value, sx, sy + 8, { width: statColW - 8, align: 'center' });
            doc.fontSize(7).font('Helvetica').fillColor(TEXT_LIGHT)
               .text(s.label, sx, sy + 34, { width: statColW - 8, align: 'center' });
        });

        y += scoreBoxH + 24;

        // ── Question-by-question table ────────────────────────────────────────
        doc.fontSize(12).font('Helvetica-Bold').fillColor(TEXT_DARK)
           .text('Question Breakdown', M, y);
        y += 18;

        // Table header
        const COLS = [
            { label: '#',        x: M,       w: 28,                align: 'center' },
            { label: 'Question', x: M + 28,  w: CONTENT_W - 28 - 80 - 60 - 50, align: 'left' },
            { label: 'Points',   x: M + CONTENT_W - 80 - 60 - 50, w: 50, align: 'center' },
            { label: 'Your Ans', x: M + CONTENT_W - 80 - 60,      w: 60, align: 'center' },
            { label: 'Result',   x: M + CONTENT_W - 80,           w: 80, align: 'center' },
        ];

        const ROW_H  = 28;
        const HDR_H  = 26;

        // Header bg
        doc.rect(M, y, CONTENT_W, HDR_H).fill(BRAND_PRIMARY);
        COLS.forEach((c) => {
            doc.fontSize(8).font('Helvetica-Bold').fillColor('#FFFFFF')
               .text(c.label, c.x + 4, y + 8, { width: c.w - 8, align: c.align as any });
        });
        y += HDR_H;

        // Rows — build a map of questionId → answer
        const answerMap = new Map<string, any>();
        answers.forEach((a: any) => answerMap.set(a.questionId, a));

        const questions = exam.questions as any[];

        for (let i = 0; i < questions.length; i++) {
            const eq       = questions[i];
            const q        = eq.question;
            const ans      = answerMap.get(q.id);
            const isCorrect = ans?.isCorrect ?? null;
            const rowBg    = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC';

            // Check if we need a new page
            if (y + ROW_H > H - 60) {
                doc.addPage({ size: 'A4', layout: 'portrait', margins: { top: 0, bottom: 0, left: 0, right: 0 } });
                // Repeat header
                doc.rect(M, M, CONTENT_W, HDR_H).fill(BRAND_PRIMARY);
                COLS.forEach((c) => {
                    doc.fontSize(8).font('Helvetica-Bold').fillColor('#FFFFFF')
                       .text(c.label, c.x + 4, M + 8, { width: c.w - 8, align: c.align as any });
                });
                y = M + HDR_H;
            }

            // Row background
            doc.rect(M, y, CONTENT_W, ROW_H).fill(rowBg);

            // Row border bottom
            doc.moveTo(M, y + ROW_H).lineTo(M + CONTENT_W, y + ROW_H)
               .lineWidth(0.5).strokeColor(BORDER_COLOUR).stroke();

            // #
            doc.fontSize(8).font('Helvetica').fillColor(TEXT_MID)
               .text(String(i + 1), COLS[0].x + 4, y + 9, { width: COLS[0].w - 8, align: 'center' });

            // Question text — truncate to 2 lines
            const qText = this._truncate(q.text, 90);
            doc.fontSize(8).font('Helvetica').fillColor(TEXT_DARK)
               .text(qText, COLS[1].x + 4, y + 9, { width: COLS[1].w - 8, lineBreak: false });

            // Points
            doc.fontSize(8).font('Helvetica').fillColor(TEXT_MID)
               .text(String(eq.points ?? 1), COLS[2].x + 4, y + 9, { width: COLS[2].w - 8, align: 'center' });

            // Answer status (answered / not answered)
            const ansLabel = ans ? 'Answered' : 'Skipped';
            doc.fontSize(7).fillColor(ans ? TEXT_MID : '#F59E0B')
               .text(ansLabel, COLS[3].x + 4, y + 9, { width: COLS[3].w - 8, align: 'center' });

            // Result badge
            if (isCorrect === null) {
                // Not answered
                doc.roundedRect(COLS[4].x + 8, y + 6, COLS[4].w - 16, 16, 8)
                   .fill('#F1F5F9');
                doc.fontSize(7).font('Helvetica').fillColor(TEXT_LIGHT)
                   .text('—', COLS[4].x + 4, y + 10, { width: COLS[4].w - 8, align: 'center' });
            } else {
                const badgeC = isCorrect ? PASS_GREEN : FAIL_RED;
                doc.roundedRect(COLS[4].x + 8, y + 6, COLS[4].w - 16, 16, 8).fill(badgeC);
                doc.fontSize(7).font('Helvetica-Bold').fillColor('#FFFFFF')
                   .text(isCorrect ? 'Correct' : 'Wrong', COLS[4].x + 4, y + 10, { width: COLS[4].w - 8, align: 'center' });
            }

            y += ROW_H;
        }

        // ── Footer ─────────────────────────────────────────────────────────────
        this._addFooter(doc, W, H, M, result.id, TEXT_LIGHT, BORDER_COLOUR);
    }

    // ─── PDF drawing helpers ──────────────────────────────────────────────────

    private _label(doc: any, x: number, y: number, text: string, colour: string) {
        doc.fontSize(7).font('Helvetica').fillColor(colour).text(text, x, y);
    }

    private _value(doc: any, x: number, y: number, text: string, colour: string) {
        doc.fontSize(10).font('Helvetica-Bold').fillColor(colour).text(text, x, y);
    }

    private _truncate(text: string, max: number): string {
        if (text.length <= max) return text;
        return text.slice(0, max) + '…';
    }

    /**
     * Draw a donut chart using two arcs.
     * filled: percentage (0–100)
     */
    private _drawDonut(
        doc: any,
        cx: number, cy: number,
        outerR: number, thickness: number,
        pct: number,
        fillColour: string,
        bgColour: string
    ) {
        // Background full circle
        doc.circle(cx, cy, outerR).lineWidth(thickness).strokeColor(bgColour).stroke();

        // Foreground arc
        if (pct <= 0) return;

        const angle = (pct / 100) * Math.PI * 2;
        const startAngle = -Math.PI / 2;
        const endAngle   = startAngle + angle;

        // PDFKit doesn't have a strokeArc — we approximate with many small line segments
        const steps = Math.max(60, Math.round(pct * 2));
        const innerR = outerR - thickness;

        doc.save();

        // Draw arc as a stroked path using the midRadius
        const midR = outerR - thickness / 2;
        const points: [number, number][] = [];
        for (let s = 0; s <= steps; s++) {
            const a = startAngle + (angle * s) / steps;
            points.push([cx + midR * Math.cos(a), cy + midR * Math.sin(a)]);
        }

        doc.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
            doc.lineTo(points[i][0], points[i][1]);
        }

        doc.lineWidth(thickness)
           .lineCap('round')
           .strokeColor(fillColour)
           .stroke();

        doc.restore();
    }

    private _addFooter(
        doc: any,
        W: number, H: number, M: number,
        resultId: string,
        colour: string,
        borderColour: string
    ) {
        const fy = H - 36;
        doc.moveTo(M, fy).lineTo(W - M, fy)
           .lineWidth(0.5).strokeColor(borderColour).stroke();

        doc.fontSize(7).font('Helvetica').fillColor(colour)
           .text(
               `Generated by KrossCheck  •  Result ID: ${resultId}  •  ${new Date().toLocaleString('en-NG')}`,
               M, fy + 8,
               { width: W - M * 2, align: 'center' }
           );
    }
}