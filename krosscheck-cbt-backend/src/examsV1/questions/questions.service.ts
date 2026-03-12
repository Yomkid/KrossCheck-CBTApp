// src/modules/questions/questions.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateQuestionDto, QuestionType } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { QueryQuestionsDto } from './dto/query-questions.dto';
import { UploadsService } from '../../uploads/uploads.service';

import {
    normalizeOptions,
    normalizeAnswer,
    normalizeMedia,
    normalizeType,
    normalizeDifficulty,
    normalizeQuestionDto,
} from './utils/question-normalizers';

import * as unzipper from 'unzipper';
import * as csv from 'csv-parse/sync';
import * as xlsx from 'xlsx';

@Injectable()
export class QuestionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly audit: AuditLogsService,
        private readonly uploadsService: UploadsService,
    ) { }

    // -------------------------
    // CRUD
    // -------------------------
    async list(orgId: string, query: QueryQuestionsDto) {
        const { search, tags, difficulty, take = 50, skip = 0 } = query;

        const [items, total] = await this.prisma.$transaction([
            this.prisma.question.findMany({
                where: {
                    orgId,
                    ...(difficulty ? { difficulty } : {}),
                    ...(tags?.length ? { tags: { hasSome: tags } } : {}),
                    ...(search ? { text: { contains: search, mode: 'insensitive' } } : {}),
                },
                take,
                skip,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.question.count({
                where: {
                    orgId,
                    ...(difficulty ? { difficulty } : {}),
                    ...(tags?.length ? { tags: { hasSome: tags } } : {}),
                    ...(search ? { text: { contains: search, mode: 'insensitive' } } : {}),
                },
            }),
        ]);

        // 🔑 normalize options into array
        // const normalizedItems = items.map((q) => ({
        //     ...q,
        //     options: Object.entries(q.options || {}).map(([key, opt]: any) => ({
        //         key,
        //         value: opt.value,
        //     })),
        // }));

        // In your list method
        const normalizedItems = items.map((q) => ({
            ...q,
            options: Array.isArray(q.options) ? q.options : [] // Ensure it's always an array
        }));

        return { items: normalizedItems, total };

        // return { items: normalizedItems, total };
    }



    async getOne(orgId: string, questionId: string) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId } });
        if (!q || (q.orgId && q.orgId !== orgId)) throw new NotFoundException('Question not found in this org');
        return q;
    }

    async create(orgId: string, userId: string, dto: CreateQuestionDto, req?: any) {
        // Basic validation
        if ((dto.type ?? QuestionType.MULTIPLE_CHOICE) === QuestionType.MULTIPLE_CHOICE) {
            if (!dto.options || dto.options.length < 2) {
                throw new BadRequestException('Multiple choice questions must provide at least 2 options');
            }
            if (!dto.answer) throw new BadRequestException('Answer required');
        }

        // Build payload using normalizers
        const payload = {
            text: dto.text,
            type: normalizeType(dto.type),
            options: normalizeOptions(dto.options) as any, // Prisma expects JSON-ish
            correctAnswer: normalizeAnswer(dto.answer) ?? '',
            explanation: dto.explanation ?? null,
            difficulty: normalizeDifficulty(dto.difficulty) ?? null,
            tags: dto.tags ?? [],
            media: normalizeMedia(dto.media) ?? null, // 👈 renamed from image to match your schema
            createdBy: userId,
            updatedBy: userId,
            org: { connect: { id: orgId } }, // 👈 relation connect instead of raw orgId
        };

        const created = await this.prisma.question.create({ data: payload });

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
        });

        return created;
    }


    async update(orgId: string, questionId: string, userId: string, dto: UpdateQuestionDto, req?: any) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId } });
        if (!q || (q.orgId && q.orgId !== orgId)) {
            throw new NotFoundException('Question not found in this org');
        }

        const updateData: Prisma.QuestionUpdateInput = {
            text: dto.text ?? q.text,
            type: dto.type ? normalizeType(dto.type) : (q.type as any),
            options: dto.options !== undefined ? (normalizeOptions(dto.options) as any) : (q.options as any),
            correctAnswer: dto.answer !== undefined ? (normalizeAnswer(dto.answer) as any) : (q.correctAnswer as any),
            explanation: dto.explanation ?? q.explanation,
            difficulty: dto.difficulty ? normalizeDifficulty(dto.difficulty) ?? null : q.difficulty,
            tags: dto.tags ?? q.tags,
            media: dto.media !== undefined ? (normalizeMedia(dto.media) as any) : (q.media as any),
            updatedBy: userId,
        };

        const updated = await this.prisma.question.update({
            where: { id: questionId },
            data: updateData as any,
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
        });

        return updated;
    }

    async remove(orgId: string, questionId: string, userId: string, req?: any) {
        const q = await this.prisma.question.findUnique({ where: { id: questionId }, include: { examQuestions: true } });
        if (!q || (q.orgId && q.orgId !== orgId)) throw new NotFoundException('Question not found in this org');
        if (q.examQuestions && q.examQuestions.length > 0) throw new BadRequestException('Cannot delete a question that is attached to exams');

        const deleted = await this.prisma.question.delete({ where: { id: questionId } });

        await this.audit.log({
            orgId,
            userId,
            action: 'QUESTION_DELETED',
            entityType: 'Question',
            entityId: deleted.id,
            entityName: deleted.text.slice(0, 80),
        });

        return { success: true };
    }

    // -------------------------------------
    // Bulk upload from DTO array
    // -------------------------------------
    async bulkUpload(orgId: string, userId: string, questions: CreateQuestionDto[], updateDuplicates = false) {
        if (!questions || questions.length === 0) throw new BadRequestException('No questions provided');

        const results = { created: 0, updated: 0, skipped: 0, errors: 0 };

        for (const q of questions) {
            try {
                // Basic validation
                if (!q.text || !q.type) {
                    results.errors++;
                    continue;
                }
                if (q.type === QuestionType.MULTIPLE_CHOICE && (!q.options || q.options.length < 2)) {
                    results.errors++;
                    continue;
                }

                const existing = await this.prisma.question.findFirst({
                    where: {
                        org: { id: orgId },
                        text: q.text
                    }
                });

                const payload = {
                    org: {
                        connect: { id: orgId }  // ✅ Correct way to connect organization
                    },
                    text: q.text,
                    type: normalizeType(q.type),
                    options: normalizeOptions(q.options) as any,
                    correctAnswer: normalizeAnswer(q.answer) ?? '',
                    explanation: q.explanation ?? null,
                    difficulty: normalizeDifficulty(q.difficulty) ?? null,
                    tags: q.tags ?? [],
                    media: normalizeMedia(q.media) ?? null,
                    createdBy: userId,
                    updatedBy: userId,
                };

                if (existing) {
                    if (updateDuplicates) {
                        await this.prisma.question.update({
                            where: { id: existing.id },
                            data: {
                                ...payload,
                                org: undefined // Remove org from update as it shouldn't change
                            } as any
                        });
                        results.updated++;
                    } else {
                        results.skipped++;
                    }
                } else {
                    await this.prisma.question.create({ data: payload as any });
                    results.created++;
                }
            } catch (err) {
                console.error('Error processing question:', q?.text, err);
                results.errors++;
            }
        }

        return results;
    }


    // -------------------------------------
    // Bulk Upload ZIP (CSV/XLSX inside ZIP + files) - FIXED
    // -------------------------------------
    async bulkUploadZip(orgId: string, userId: string, file: Express.Multer.File, updateDuplicates = false) {
        if (!file) throw new BadRequestException('No ZIP file provided');

        const questions: CreateQuestionDto[] = [];
        const zipDir = await unzipper.Open.buffer(file.buffer);

        // Build map filename -> Buffer (with full paths as keys)
        const fileMap = new Map<string, Buffer>();
        for (const entry of zipDir.files) {
            if (entry.type === 'File') {
                fileMap.set(entry.path, await entry.buffer());
            }
        }

        // Debug: Log all files in ZIP
        console.log('Files in ZIP:', Array.from(fileMap.keys()));

        // Find CSV/XLSX inside ZIP
        const dataFileEntry = Array.from(fileMap.keys()).find((f) =>
            f.toLowerCase().endsWith('.csv') ||
            f.toLowerCase().endsWith('.xlsx') ||
            f.toLowerCase().endsWith('.xls'),
        );
        if (!dataFileEntry) throw new BadRequestException('No CSV/XLSX file found in ZIP');

        const dataBuf = fileMap.get(dataFileEntry)!;
        let rows: any[] = [];

        if (dataFileEntry.toLowerCase().endsWith('.csv')) {
            rows = csv.parse(dataBuf.toString(), { columns: true, skip_empty_lines: true });
        } else {
            const workbook = xlsx.read(dataBuf, { type: 'buffer' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            rows = xlsx.utils.sheet_to_json(sheet);
        }

        // Process rows
        for (const [index, row] of rows.entries()) {
            try {
                // Debug: Log the current row and media references
                console.log(`Processing row ${index + 1}:`, {
                    questionText: row.QuestionText,
                    questionMedia: row.QuestionMedia,
                    optionAMedia: row.OptionAMedia,
                    optionBMedia: row.OptionBMedia,
                    optionCMedia: row.OptionCMedia,
                    optionDMedia: row.OptionDMedia,
                    // ... add other media fields as needed
                });

                // Upload question media - FIXED: Use exact path matching
                let questionMedia: any | undefined = undefined;
                if (row.QuestionMedia) {
                    // Find the exact file path in the ZIP
                    const mediaFileEntry = this.findFileInMap(fileMap, row.QuestionMedia);
                    if (mediaFileEntry) {
                        try {
                            const uploadRes = await this.uploadsService.uploadFile(
                                orgId,
                                userId,
                                {
                                    originalname: this.getFileName(mediaFileEntry),
                                    buffer: fileMap.get(mediaFileEntry)!,
                                    mimetype: this.getMimeType(mediaFileEntry),
                                    size: fileMap.get(mediaFileEntry)!.length,
                                    fieldname: 'file',
                                    encoding: '7bit',
                                } as Express.Multer.File,
                            );
                            questionMedia = { type: 'image', url: uploadRes.file.url };
                            console.log(`Uploaded question media: ${mediaFileEntry} -> ${uploadRes.file.url}`);
                        } catch (uploadError) {
                            console.error(`Failed to upload question media for row ${index + 1}:`, row.QuestionMedia, uploadError);
                        }
                    } else {
                        console.warn(`Question media file not found in ZIP: ${row.QuestionMedia}`);
                    }
                }

                // Build options array - FIXED: Use exact path matching
                const options: any[] = [];
                for (const key of ['A', 'B', 'C', 'D']) {
                    const optionText = row[`Option${key}`];
                    const optionMediaRef = row[`Option${key}Media`];

                    if (optionText) {
                        let optionMedia: any | undefined = undefined;
                        if (optionMediaRef) {
                            // Find the exact file path in the ZIP
                            const mediaFileEntry = this.findFileInMap(fileMap, optionMediaRef);
                            if (mediaFileEntry) {
                                try {
                                    const uploadRes = await this.uploadsService.uploadFile(
                                        orgId,
                                        userId,
                                        {
                                            originalname: this.getFileName(mediaFileEntry),
                                            buffer: fileMap.get(mediaFileEntry)!,
                                            mimetype: this.getMimeType(mediaFileEntry),
                                            size: fileMap.get(mediaFileEntry)!.length,
                                            fieldname: 'file',
                                            encoding: '7bit',
                                        } as Express.Multer.File,
                                    );
                                    optionMedia = { type: 'image', url: uploadRes.file.url };
                                    console.log(`Uploaded option ${key} media: ${mediaFileEntry} -> ${uploadRes.file.url}`);
                                } catch (uploadError) {
                                    console.error(`Failed to upload option ${key} media for row ${index + 1}:`, optionMediaRef, uploadError);
                                }
                            } else {
                                console.warn(`Option ${key} media file not found in ZIP: ${optionMediaRef}`);
                            }
                        }

                        options.push({
                            key,
                            text: String(optionText ?? ''),
                            media: optionMedia,
                        });
                    }
                }

                // Parse answer and normalize
                let answer: string | string[] | undefined = row.CorrectAnswer ?? undefined;
                if (typeof answer === 'string' && answer.includes(',')) {
                    answer = answer.split(',').map((a: string) => a.trim());
                }

                // Build DTO
                const dto: CreateQuestionDto = {
                    text: String(row.QuestionText ?? '').trim(),
                    type: normalizeType(row.Type),
                    options: options.length > 0 ? options : undefined,
                    answer: normalizeAnswer(answer) as any,
                    explanation: row.Explanation ? String(row.Explanation) : undefined,
                    difficulty: normalizeDifficulty(row.Difficulty) ?? undefined,
                    tags: row.Tags ? String(row.Tags).split(',').map((t: string) => t.trim()) : undefined,
                    media: questionMedia,
                };

                questions.push(dto);
            } catch (rowError) {
                console.error(`Error processing row ${index + 1}:`, rowError);
            }
        }

        // Reuse bulkUpload for insertion
        return this.bulkUpload(orgId, userId, questions, updateDuplicates);
    }

    // NEW: Helper method to find file in map with flexible matching
    private findFileInMap(fileMap: Map<string, Buffer>, targetPath: string): string | undefined {
        const targetFileName = this.getFileName(targetPath);

        // First try exact match
        if (fileMap.has(targetPath)) {
            return targetPath;
        }

        // Then try with media/ prefix if not already there
        const mediaPath = targetPath.startsWith('media/') ? targetPath : `media/${targetPath}`;
        if (fileMap.has(mediaPath)) {
            return mediaPath;
        }

        // Then try to find by filename only (case insensitive)
        for (const [filePath] of fileMap) {
            if (this.getFileName(filePath).toLowerCase() === targetFileName.toLowerCase()) {
                return filePath;
            }
        }

        return undefined;
    }

    // Helper method to get file name from path
    private getFileName(filePath: string): string {
        return filePath.split('/').pop() || filePath;
    }

    // Helper method to get MIME type from filename
    private getMimeType(filename: string): string {
        const extension = filename.split('.').pop()?.toLowerCase();
        const mimeTypes: { [key: string]: string } = {
            'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'gif': 'image/gif',
            'svg': 'image/svg+xml', 'webp': 'image/webp', 'mp3': 'audio/mpeg', 'wav': 'audio/wav',
            'mp4': 'video/mp4', 'mov': 'video/quicktime', 'avi': 'video/x-msvideo', 'pdf': 'application/pdf',
        };
        return extension && mimeTypes[extension] ? mimeTypes[extension] : 'application/octet-stream';
    }







    /** ✅ NEW: Get a question for public access (used in public exams) */
  async getPublicQuestion(questionId: string, userId?: string) {
    const question = await this.prisma.question.findUnique({ 
      where: { id: questionId } 
    });
    
    if (!question) {
      throw new NotFoundException('Question not found');
    }

    // For public access, we need to check if this question is used in any public exam
    const examQuestion = await this.prisma.examQuestion.findFirst({
      where: {
        questionId: questionId,
        exam: {
          isPublic: true,
          status: 'PUBLISHED'
        }
      },
      include: {
        exam: {
          select: {
            id: true,
            isPublic: true,
            status: true
          }
        }
      }
    });

    if (!examQuestion) {
      throw new BadRequestException('Question is not available for public access');
    }

    // Return question but exclude sensitive information
    const { correctAnswer, createdBy, updatedBy, orgId, ...publicQuestion } = question;
    
    return {
      ...publicQuestion,
      // Return options as array for consistency
      options: Array.isArray(question.options) ? question.options : []
    };
  }

  /** ✅ NEW: Get multiple questions for public access (used in public exams) */
  async getPublicQuestions(questionIds: string[], userId?: string) {
    if (!questionIds || questionIds.length === 0) {
      return [];
    }

    // Verify all questions are used in public exams
    const examQuestions = await this.prisma.examQuestion.findMany({
      where: {
        questionId: { in: questionIds },
        exam: {
          isPublic: true,
          status: 'PUBLISHED'
        }
      },
      include: {
        exam: {
          select: {
            id: true,
            isPublic: true,
            status: true
          }
        },
        question: true
      }
    });

    // Check if we found all questions
    const foundQuestionIds = examQuestions.map(eq => eq.questionId);
    const missingQuestions = questionIds.filter(id => !foundQuestionIds.includes(id));
    
    if (missingQuestions.length > 0) {
      throw new BadRequestException(
        `Some questions are not available for public access: ${missingQuestions.join(', ')}`
      );
    }

    // Return questions without sensitive information
    return examQuestions.map(eq => {
      const { correctAnswer, createdBy, updatedBy, orgId, ...publicQuestion } = eq.question;
      return {
        ...publicQuestion,
        // Return options as array for consistency
        options: Array.isArray(eq.question.options) ? eq.question.options : [],
        points: eq.points || 1,
        order: eq.order
      };
    });
  }

  /** ✅ NEW: Validate if questions can be accessed publicly */
  async validatePublicQuestionsAccess(questionIds: string[]): Promise<boolean> {
    if (!questionIds || questionIds.length === 0) {
      return true;
    }

    const examQuestions = await this.prisma.examQuestion.findMany({
      where: {
        questionId: { in: questionIds },
        exam: {
          isPublic: true,
          status: 'PUBLISHED'
        }
      },
      select: {
        questionId: true
      }
    });

    const accessibleQuestionIds = examQuestions.map(eq => eq.questionId);
    return questionIds.every(id => accessibleQuestionIds.includes(id));
  }
}
