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

@Injectable()
export class ExamsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) {}

  async list(orgId: string, query: QueryExamsDto) {
    const where: any = { orgId };
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.exam.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: query.skip ?? 0,
        take: query.take ?? 25,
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
        },
      }),
      this.prisma.exam.count({ where }),
    ]);

    return { items, total };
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

    return exam;
    // (Frontends normally separate “get exam shell” vs “get exam with full questions”)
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
}
