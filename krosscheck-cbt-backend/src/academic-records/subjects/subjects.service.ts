import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { QuerySubjectsDto } from './dto/query-subjects.dto';

@Injectable()
export class SubjectsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) {}

  // ─── Guard helper ─────────────────────────────────────────────────────────────
  private async resolveSubject(orgId: string, subjectId: string) {
    const subject = await this.prisma.academicSubject.findUnique({
      where: { id: subjectId },
    });
    if (!subject || subject.orgId !== orgId) {
      throw new NotFoundException('Subject not found in this organization');
    }
    return subject;
  }

  // ─── List ─────────────────────────────────────────────────────────────────────
  async list(orgId: string, query: QuerySubjectsDto) {
    const where: any = { orgId };

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true' || query.isActive === true;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = query.skip ? Number(query.skip) : 0;
    const take = query.take ? Number(query.take) : 50;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.academicSubject.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take,
        include: {
          _count: {
            select: { classes: true },
          },
        },
      }),
      this.prisma.academicSubject.count({ where }),
    ]);

    const transformed = items.map((s) => ({
      ...s,
      classCount: s._count.classes,
      _count: undefined,
    }));

    return { items: transformed, total };
  }

  // ─── Get one ──────────────────────────────────────────────────────────────────
  async getOne(orgId: string, subjectId: string) {
    const subject = await this.prisma.academicSubject.findUnique({
      where: { id: subjectId },
      include: {
        classes: {
          where: { isActive: true },
          include: {
            class: {
              select: { id: true, name: true, section: true, level: true },
            },
            teacher: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                avatar: true,
              },
            },
          },
          orderBy: { class: { order: 'asc' } },
        },
        _count: {
          select: { classes: true },
        },
      },
    });

    if (!subject || subject.orgId !== orgId) {
      throw new NotFoundException('Subject not found in this organization');
    }

    return {
      ...subject,
      classCount: subject._count.classes,
      _count: undefined,
    };
  }

  // ─── Create ───────────────────────────────────────────────────────────────────
  async create(
    orgId: string,
    userId: string,
    dto: CreateSubjectDto,
    req?: any,
  ) {
    // Check duplicate name
    const existing = await this.prisma.academicSubject.findUnique({
      where: { orgId_name: { orgId, name: dto.name } },
    });
    if (existing) {
      throw new BadRequestException(
        `A subject named "${dto.name}" already exists in this organization`,
      );
    }

    // Check duplicate code if provided
    if (dto.code) {
      const existingCode = await this.prisma.academicSubject.findFirst({
        where: { orgId, code: dto.code },
      });
      if (existingCode) {
        throw new BadRequestException(
          `A subject with code "${dto.code}" already exists in this organization`,
        );
      }
    }

    const created = await this.prisma.academicSubject.create({
      data: {
        orgId,
        name: dto.name,
        code: dto.code,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECT_CREATED',
      entityType: 'AcademicSubject',
      entityId: created.id,
      entityName: created.name,
      metadata: { code: created.code },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return created;
  }

  // ─── Bulk create ──────────────────────────────────────────────────────────────
  async bulkCreate(
    orgId: string,
    userId: string,
    dtos: CreateSubjectDto[],
    req?: any,
  ) {
    if (!dtos.length) {
      throw new BadRequestException('No subjects provided');
    }

    const results: {
      success: boolean;
      subject?: any;
      error?: string;
      row: number;
    }[] = [];

    let createdCount = 0;

    for (let i = 0; i < dtos.length; i++) {
      const dto = dtos[i];
      try {
        if (!dto.name) throw new Error('Name is required');

        // Check name duplicate
        const existingName = await this.prisma.academicSubject.findUnique({
          where: { orgId_name: { orgId, name: dto.name } },
        });
        if (existingName) {
          throw new Error(`Subject "${dto.name}" already exists`);
        }

        // Check code duplicate if provided
        if (dto.code) {
          const existingCode = await this.prisma.academicSubject.findFirst({
            where: { orgId, code: dto.code },
          });
          if (existingCode) {
            throw new Error(`Code "${dto.code}" already in use`);
          }
        }

        const created = await this.prisma.academicSubject.create({
          data: {
            orgId,
            name: dto.name,
            code: dto.code,
            description: dto.description,
            isActive: dto.isActive ?? true,
          },
        });

        results.push({ success: true, subject: created, row: i + 1 });
        createdCount++;
      } catch (err: any) {
        results.push({ success: false, error: err.message, row: i + 1 });
      }
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECTS_BULK_CREATED',
      entityType: 'AcademicSubject',
      entityId: results
        .filter((r) => r.success)
        .map((r) => r.subject?.id)
        .join(','),
      entityName: `${createdCount} subjects created`,
      metadata: {
        total: dtos.length,
        created: createdCount,
        errors: results.filter((r) => !r.success).length,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return {
      total: dtos.length,
      created: createdCount,
      errors: results.filter((r) => !r.success),
      subjects: results.filter((r) => r.success).map((r) => r.subject),
    };
  }

  // ─── Update ───────────────────────────────────────────────────────────────────
  async update(
    orgId: string,
    subjectId: string,
    userId: string,
    dto: UpdateSubjectDto,
    req?: any,
  ) {
    const subject = await this.resolveSubject(orgId, subjectId);

    // Check name uniqueness if changing
    if (dto.name && dto.name !== subject.name) {
      const existing = await this.prisma.academicSubject.findUnique({
        where: { orgId_name: { orgId, name: dto.name } },
      });
      if (existing) {
        throw new BadRequestException(
          `A subject named "${dto.name}" already exists in this organization`,
        );
      }
    }

    // Check code uniqueness if changing
    if (dto.code && dto.code !== subject.code) {
      const existing = await this.prisma.academicSubject.findFirst({
        where: { orgId, code: dto.code },
      });
      if (existing) {
        throw new BadRequestException(
          `A subject with code "${dto.code}" already exists in this organization`,
        );
      }
    }

    const updated = await this.prisma.academicSubject.update({
      where: { id: subjectId },
      data: {
        name: dto.name ?? subject.name,
        code: dto.code ?? subject.code,
        description: dto.description ?? subject.description,
        isActive: dto.isActive ?? subject.isActive,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECT_UPDATED',
      entityType: 'AcademicSubject',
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

  // ─── Toggle status ────────────────────────────────────────────────────────────
  async toggleStatus(
    orgId: string,
    subjectId: string,
    userId: string,
    req?: any,
  ) {
    const subject = await this.resolveSubject(orgId, subjectId);

    const updated = await this.prisma.academicSubject.update({
      where: { id: subjectId },
      data: { isActive: !subject.isActive },
    });

    await this.audit.log({
      orgId,
      userId,
      action: updated.isActive
        ? 'ACADEMIC_SUBJECT_ACTIVATED'
        : 'ACADEMIC_SUBJECT_DEACTIVATED',
      entityType: 'AcademicSubject',
      entityId: updated.id,
      entityName: updated.name,
      metadata: { isActive: updated.isActive },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return updated;
  }

  // ─── Delete ───────────────────────────────────────────────────────────────────
  async remove(
    orgId: string,
    subjectId: string,
    userId: string,
    req?: any,
  ) {
    const subject = await this.prisma.academicSubject.findUnique({
      where: { id: subjectId },
      include: {
        _count: { select: { classes: true } },
      },
    });

    if (!subject || subject.orgId !== orgId) {
      throw new NotFoundException('Subject not found in this organization');
    }

    if (subject._count.classes > 0) {
      throw new BadRequestException(
        'Cannot delete a subject that is assigned to one or more classes. Remove it from all classes first.',
      );
    }

    await this.prisma.academicSubject.delete({ where: { id: subjectId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECT_DELETED',
      entityType: 'AcademicSubject',
      entityId: subject.id,
      entityName: subject.name,
      metadata: {},
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  // ─── Helper: resolve subject for other services ───────────────────────────────
  async resolveSubjectById(orgId: string, subjectId: string) {
    return this.resolveSubject(orgId, subjectId);
  }
}