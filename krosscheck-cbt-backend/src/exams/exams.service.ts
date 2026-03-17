import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { QueryExamsDto } from './dto/query-exams.dto';
import { BulkCreateExamDto } from './dto/bulk-create-exam.dto';

@Injectable()
export class ExamsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) { }

  // exams.service.ts
  async list(orgId: string, query: QueryExamsDto) {
    const where: any = { orgId };
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = query.skip ? Number(query.skip) : 0;
    const take = query.take ? Number(query.take) : 25;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.exam.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take,
        select: {
          id: true,
          orgId: true,
          title: true,
          description: true,
          duration: true,
          passingScore: true,
          maxAttempts: true,
          status: true,
          publishedAt: true,
          createdAt: true,
          updatedAt: true,
          // Add question count
          _count: {
            select: {
              questions: true
            }
          }
        },
      }),
      this.prisma.exam.count({ where }),
    ]);

    // Transform the data to include questionCount
    const transformedItems = items.map(exam => ({
      ...exam,
      questionCount: exam._count.questions
    }));

    return { items: transformedItems, total };
  }

  async create(orgId: string, userId: string, dto: CreateExamDto, req?: any) {
    // Optional: enforce business rules (e.g., ARCHIVED not allowed at creation)
    const status = dto.status ?? 'DRAFT';
    if (status === 'ARCHIVED') {
      throw new BadRequestException('Cannot create an archived exam');
    }

    const created = await this.prisma.exam.create({
      data: {
        orgId,
        title: dto.title,
        description: dto.description,
        duration: dto.duration,
        passingScore: dto.passingScore,
        maxAttempts: dto.maxAttempts,
        status,
        questionLimit: dto.questionLimit, // ✅ ADD THIS LINE
        createdBy: userId,
        updatedBy: userId,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'EXAM_CREATED',
      entityType: 'Exam',
      entityId: created.id,
      entityName: created.title,
      metadata: { status: created.status },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return created;
  }

  // exams.service.ts - getOne method
  async getOne(orgId: string, examId: string) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          include: {
            question: {
              select: {
                id: true,
                text: true,
                type: true,
                difficulty: true,
                tags: true,
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!exam || exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found in this organization');
    }

    // Add questionCount for consistency
    return {
      ...exam,
      questionCount: exam.questions.length
    };
  }

  async update(orgId: string, examId: string, userId: string, dto: UpdateExamDto, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam || exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found in this organization');
    }

    // Optional: status transition constraints
    if (exam.status === 'ARCHIVED' && dto.status && dto.status !== 'ARCHIVED') {
      throw new ForbiddenException('Cannot modify an archived exam');
    }

    const updated = await this.prisma.exam.update({
      where: { id: examId },
      data: {
        title: dto.title ?? exam.title,
        description: dto.description ?? exam.description,
        duration: dto.duration ?? exam.duration,
        passingScore: dto.passingScore ?? exam.passingScore,
        maxAttempts: dto.maxAttempts ?? exam.maxAttempts,
        status: dto.status ?? exam.status,
        questionLimit: dto.questionLimit ?? exam.questionLimit, // ✅ ADD THIS LINE
        updatedBy: userId,
        publishedAt:
          (dto.status ?? exam.status) === 'PUBLISHED'
            ? exam.publishedAt ?? new Date()
            : (dto.status ?? exam.status) === 'DRAFT'
              ? null
              : exam.publishedAt, // keep existing on ARCHIVED unless you want null
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'EXAM_UPDATED',
      entityType: 'Exam',
      entityId: updated.id,
      entityName: updated.title,
      metadata: { changes: dto },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return updated;
  }

  async remove(orgId: string, examId: string, userId: string, req?: any) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: { attempts: true },
    });
    if (!exam || exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found in this organization');
    }

    // Safety: forbid delete if attempts exist (or switch to soft-delete / archive)
    if (exam.attempts.length > 0) {
      throw new BadRequestException('Cannot delete an exam that has attempts');
    }

    const deleted = await this.prisma.exam.delete({ where: { id: examId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'EXAM_DELETED',
      entityType: 'Exam',
      entityId: deleted.id,
      entityName: deleted.title,
      metadata: {},
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  async bulkCreate(orgId: string, userId: string, dto: BulkCreateExamDto, req?: any) {
    if (!dto.exams.length) {
      throw new BadRequestException('No exams provided for bulk upload')
    }

    const results: {
      success: boolean
      exam?: any
      error?: string
      row: number
    }[] = []

    let createdCount = 0

    for (let i = 0; i < dto.exams.length; i++) {
      const exam = dto.exams[i]
      try {
        // Basic validation
        if (!exam.title) throw new Error('Title is required')
        if (exam.status && !['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(exam.status.toUpperCase())) {
          throw new Error(`Invalid status: ${exam.status}`)
        }

        const created = await this.prisma.exam.create({
          data: {
            orgId,
            title: exam.title,
            description: exam.description,
            duration: exam.duration ? Number(exam.duration) : null,
            passingScore: exam.passingScore ? Number(exam.passingScore) : null,
            maxAttempts: exam.maxAttempts ? Number(exam.maxAttempts) : null,
            status: exam.status?.toUpperCase() ?? 'DRAFT',
            questionLimit: exam.questionLimit ? Number(exam.questionLimit) : null, // ✅ ADD THIS LINE
            createdBy: userId,
            updatedBy: userId,
            publishedAt: exam.status?.toUpperCase() === 'PUBLISHED' ? new Date() : null,
          },
        })

        results.push({ success: true, exam: created, row: i + 1 })
        createdCount++
      } catch (err: any) {
        results.push({ success: false, error: err.message, row: i + 1 })
      }
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'EXAM_BULK_CREATED',
      entityType: 'Exam',
      entityId: results.filter(r => r.success).map(r => r.exam?.id).join(','),
      entityName: `${createdCount} exams created`,
      metadata: { total: dto.exams.length, created: createdCount, errors: results.filter(r => !r.success).length },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    })

    return {
      total: dto.exams.length,
      created: createdCount,
      errors: results.filter(r => !r.success),
      exams: results.filter(r => r.success).map(r => r.exam),
    }
  }



  // ✅ NEW: Get public exam
  async getPublicExam(examId: string) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          include: {
            question: {
              select: {
                id: true,
                text: true,
                type: true,
                options: true,
                media: true,
                difficulty: true,
                tags: true,
                // Don't include correctAnswer for public access
              }
            }
          },
          orderBy: { order: 'asc' }
        },
        // Include other relations as needed but exclude sensitive data
      }
    });

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }

    // Only return public exams
    if (!exam.isPublic) {
      throw new BadRequestException('This exam is not public');
    }

    // Only return published exams
    if (exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Exam is not published');
    }

    // Remove sensitive information
    const { orgId, createdBy, updatedBy, ...publicExam } = exam;

    return publicExam;
  }

  // ✅ NEW: List public exams
  async getPublicExams() {
    const exams = await this.prisma.exam.findMany({
      where: {
        isPublic: true,
        status: 'PUBLISHED'
      },
      select: {
        id: true,
        title: true,
        description: true,
        duration: true,
        passingScore: true,
        maxAttempts: true,
        status: true,
        isPublic: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true,
        // Don't include questions for listing
        _count: {
          select: {
            questions: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return exams.map(exam => ({
      ...exam,
      questionCount: exam._count.questions
    }));
  }




  async toggleVisibility(orgId: string, examId: string, userId: string, isPublic: boolean, req?: any) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam || exam.orgId !== orgId) {
      throw new NotFoundException('Exam not found in this organization');
    }

    // Only published exams can be made public
    if (isPublic && exam.status !== 'PUBLISHED') {
      throw new BadRequestException('Only published exams can be made public');
    }

    const updated = await this.prisma.exam.update({
      where: { id: examId },
      data: { isPublic },
    });

    await this.audit.log({
      orgId,
      userId,
      action: isPublic ? 'EXAM_MADE_PUBLIC' : 'EXAM_MADE_PRIVATE',
      entityType: 'Exam',
      entityId: updated.id,
      entityName: updated.title,
      metadata: { isPublic },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return updated;
  }

}




