import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { QueryClassesDto } from './dto/query-classes.dto';
import { AssignSubjectDto } from './dto/assign-subject.dto';
import { SetProgressionDto } from './dto/set-progression.dto';

@Injectable()
export class ClassesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) {}

  // ─── Guard helper ─────────────────────────────────────────────────────────────
  private async resolveClass(orgId: string, classId: string) {
    const cls = await this.prisma.academicClass.findUnique({
      where: { id: classId },
    });
    if (!cls || cls.orgId !== orgId) {
      throw new NotFoundException('Class not found in this organization');
    }
    return cls;
  }

  // ─── List ─────────────────────────────────────────────────────────────────────
  async list(orgId: string, query: QueryClassesDto) {
    const where: any = { orgId };

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true' || query.isActive === true;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { section: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = query.skip ? Number(query.skip) : 0;
    const take = query.take ? Number(query.take) : 50;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.academicClass.findMany({
        where,
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
        skip,
        take,
        include: {
          _count: {
            select: {
              subjects: true,
              enrollments: true,
              studentProfiles: true,
            },
          },
        },
      }),
      this.prisma.academicClass.count({ where }),
    ]);

    const transformed = items.map((c) => ({
      ...c,
      subjectCount: c._count.subjects,
      enrollmentCount: c._count.enrollments,
      studentCount: c._count.studentProfiles,
      _count: undefined,
    }));

    return { items: transformed, total };
  }

  // ─── Get one ──────────────────────────────────────────────────────────────────
  async getOne(orgId: string, classId: string) {
    const cls = await this.prisma.academicClass.findUnique({
      where: { id: classId },
      include: {
        subjects: {
          where: { isActive: true },
          include: {
            subject: {
              select: { id: true, name: true, code: true },
            },
            teacher: {
              select: { id: true, firstName: true, lastName: true, email: true, avatar: true },
            },
          },
          orderBy: { subject: { name: 'asc' } },
        },
        progressFrom: {
          include: {
            toClass: { select: { id: true, name: true, section: true } },
          },
        },
        _count: {
          select: {
            enrollments: true,
            studentProfiles: true,
          },
        },
      },
    });

    if (!cls || cls.orgId !== orgId) {
      throw new NotFoundException('Class not found in this organization');
    }

    return {
      ...cls,
      enrollmentCount: cls._count.enrollments,
      studentCount: cls._count.studentProfiles,
      nextClass: cls.progressFrom[0]?.toClass ?? null,
      _count: undefined,
    };
  }

  // ─── Create ───────────────────────────────────────────────────────────────────
  async create(
    orgId: string,
    userId: string,
    dto: CreateClassDto,
    req?: any,
  ) {
    // Check for duplicate name + section combo
    const existing = await this.prisma.academicClass.findUnique({
      where: {
        orgId_name_section: {
          orgId,
          name: dto.name,
          section: dto.section ?? '',
        },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `A class named "${dto.name}${dto.section ? ` (${dto.section})` : ''}" already exists in this organization`,
      );
    }

    // Auto-assign order if not provided
    let order = dto.order;
    if (!order) {
      const last = await this.prisma.academicClass.findFirst({
        where: { orgId },
        orderBy: { order: 'desc' },
      });
      order = last ? last.order + 1 : 1;
    }

    const created = await this.prisma.academicClass.create({
      data: {
        orgId,
        name: dto.name,
        section: dto.section,
        level: dto.level,
        description: dto.description,
        isActive: dto.isActive ?? true,
        order,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_CREATED',
      entityType: 'AcademicClass',
      entityId: created.id,
      entityName: created.name,
      metadata: { section: created.section, level: created.level },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return created;
  }

  // ─── Update ───────────────────────────────────────────────────────────────────
  async update(
    orgId: string,
    classId: string,
    userId: string,
    dto: UpdateClassDto,
    req?: any,
  ) {
    const cls = await this.resolveClass(orgId, classId);

    // Check name uniqueness if name or section is changing
    const newName = dto.name ?? cls.name;
    const newSection = dto.section ?? cls.section ?? '';

    if (newName !== cls.name || newSection !== (cls.section ?? '')) {
      const existing = await this.prisma.academicClass.findUnique({
        where: {
          orgId_name_section: { orgId, name: newName, section: newSection },
        },
      });
      if (existing && existing.id !== classId) {
        throw new BadRequestException(
          `A class named "${newName}${newSection ? ` (${newSection})` : ''}" already exists`,
        );
      }
    }

    const updated = await this.prisma.academicClass.update({
      where: { id: classId },
      data: {
        name: dto.name ?? cls.name,
        section: dto.section ?? cls.section,
        level: dto.level ?? cls.level,
        description: dto.description ?? cls.description,
        isActive: dto.isActive ?? cls.isActive,
        order: dto.order ?? cls.order,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_UPDATED',
      entityType: 'AcademicClass',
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

  // ─── Delete ───────────────────────────────────────────────────────────────────
  async remove(orgId: string, classId: string, userId: string, req?: any) {
    const cls = await this.prisma.academicClass.findUnique({
      where: { id: classId },
      include: {
        _count: {
          select: {
            enrollments: true,
            studentProfiles: true,
          },
        },
      },
    });

    if (!cls || cls.orgId !== orgId) {
      throw new NotFoundException('Class not found in this organization');
    }

    if (cls._count.enrollments > 0 || cls._count.studentProfiles > 0) {
      throw new BadRequestException(
        'Cannot delete a class that has students enrolled',
      );
    }

    await this.prisma.academicClass.delete({ where: { id: classId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_DELETED',
      entityType: 'AcademicClass',
      entityId: cls.id,
      entityName: cls.name,
      metadata: {},
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  // ─── List subjects in a class ─────────────────────────────────────────────────
  async listSubjects(orgId: string, classId: string) {
    await this.resolveClass(orgId, classId);

    const subjects = await this.prisma.classSubject.findMany({
      where: { classId },
      include: {
        subject: {
          select: { id: true, name: true, code: true, description: true },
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
        _count: {
          select: { scores: true, results: true },
        },
      },
      orderBy: { subject: { name: 'asc' } },
    });

    return subjects.map((cs) => ({
      ...cs,
      scoreCount: cs._count.scores,
      resultCount: cs._count.results,
      _count: undefined,
    }));
  }

  // ─── Assign subject to class ──────────────────────────────────────────────────
  async assignSubject(
    orgId: string,
    classId: string,
    userId: string,
    dto: AssignSubjectDto,
    req?: any,
  ) {
    await this.resolveClass(orgId, classId);

    // Verify subject belongs to this org
    const subject = await this.prisma.academicSubject.findUnique({
      where: { id: dto.subjectId },
    });
    if (!subject || subject.orgId !== orgId) {
      throw new NotFoundException('Subject not found in this organization');
    }

    // Verify teacher belongs to this org if provided
    if (dto.teacherId) {
      const membership = await this.prisma.membership.findUnique({
        where: { userId_orgId: { userId: dto.teacherId, orgId } },
      });
      if (!membership) {
        throw new NotFoundException('Teacher not found in this organization');
      }
    }

    // Check for duplicate assignment
    const existing = await this.prisma.classSubject.findUnique({
      where: { classId_subjectId: { classId, subjectId: dto.subjectId } },
    });
    if (existing) {
      throw new BadRequestException(
        'This subject is already assigned to this class',
      );
    }

    const created = await this.prisma.classSubject.create({
      data: {
        classId,
        subjectId: dto.subjectId,
        teacherId: dto.teacherId ?? null,
        isActive: true,
      },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        teacher: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECT_ASSIGNED_TO_CLASS',
      entityType: 'ClassSubject',
      entityId: created.id,
      entityName: `${subject.name} → ${classId}`,
      metadata: { classId, subjectId: dto.subjectId, teacherId: dto.teacherId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return created;
  }

  // ─── Update subject assignment ────────────────────────────────────────────────
  async updateSubjectAssignment(
    orgId: string,
    classId: string,
    classSubjectId: string,
    userId: string,
    dto: AssignSubjectDto,
    req?: any,
  ) {
    await this.resolveClass(orgId, classId);

    const classSubject = await this.prisma.classSubject.findUnique({
      where: { id: classSubjectId },
    });

    if (!classSubject || classSubject.classId !== classId) {
      throw new NotFoundException('Subject assignment not found in this class');
    }

    // Verify new teacher belongs to org if provided
    if (dto.teacherId) {
      const membership = await this.prisma.membership.findUnique({
        where: { userId_orgId: { userId: dto.teacherId, orgId } },
      });
      if (!membership) {
        throw new NotFoundException('Teacher not found in this organization');
      }
    }

    const updated = await this.prisma.classSubject.update({
      where: { id: classSubjectId },
      data: {
        teacherId: dto.teacherId ?? classSubject.teacherId,
        isActive: dto.isActive ?? classSubject.isActive,
      },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        teacher: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_SUBJECT_UPDATED',
      entityType: 'ClassSubject',
      entityId: updated.id,
      entityName: classSubjectId,
      metadata: { changes: dto },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return updated;
  }

  // ─── Remove subject from class ────────────────────────────────────────────────
  async removeSubject(
    orgId: string,
    classId: string,
    classSubjectId: string,
    userId: string,
    req?: any,
  ) {
    await this.resolveClass(orgId, classId);

    const classSubject = await this.prisma.classSubject.findUnique({
      where: { id: classSubjectId },
      include: {
        _count: { select: { scores: true, results: true } },
      },
    });

    if (!classSubject || classSubject.classId !== classId) {
      throw new NotFoundException('Subject assignment not found in this class');
    }

    if (classSubject._count.scores > 0 || classSubject._count.results > 0) {
      throw new BadRequestException(
        'Cannot remove a subject that already has scores or results recorded',
      );
    }

    await this.prisma.classSubject.delete({ where: { id: classSubjectId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_SUBJECT_REMOVED_FROM_CLASS',
      entityType: 'ClassSubject',
      entityId: classSubjectId,
      entityName: classSubjectId,
      metadata: { classId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  // ─── Get progression map ──────────────────────────────────────────────────────
  async getProgressionMap(orgId: string) {
    const progressions = await this.prisma.classProgression.findMany({
      where: { orgId },
      include: {
        fromClass: { select: { id: true, name: true, section: true, level: true } },
        toClass: { select: { id: true, name: true, section: true, level: true } },
      },
      orderBy: { fromClass: { order: 'asc' } },
    });

    // Also include classes with no progression (terminal classes / graduates)
    const allClasses = await this.prisma.academicClass.findMany({
      where: { orgId, isActive: true },
      select: { id: true, name: true, section: true, level: true, order: true },
      orderBy: { order: 'asc' },
    });

    const progressionMap = progressions.reduce(
      (acc, p) => {
        acc[p.fromClassId] = p.toClass;
        return acc;
      },
      {} as Record<string, any>,
    );

    return allClasses.map((cls) => ({
      ...cls,
      nextClass: progressionMap[cls.id] ?? null,
      isTerminal: !progressionMap[cls.id], // no next = graduation class
    }));
  }

  // ─── Set progression ──────────────────────────────────────────────────────────
  async setProgression(
    orgId: string,
    classId: string,
    userId: string,
    dto: SetProgressionDto,
    req?: any,
  ) {
    await this.resolveClass(orgId, classId);

    // Verify the target class also belongs to this org
    const toClass = await this.prisma.academicClass.findUnique({
      where: { id: dto.toClassId },
    });
    if (!toClass || toClass.orgId !== orgId) {
      throw new NotFoundException('Target class not found in this organization');
    }

    if (classId === dto.toClassId) {
      throw new BadRequestException('A class cannot progress to itself');
    }

    // Upsert — create or replace existing progression
    const progression = await this.prisma.classProgression.upsert({
      where: { orgId_fromClassId: { orgId, fromClassId: classId } },
      create: { orgId, fromClassId: classId, toClassId: dto.toClassId },
      update: { toClassId: dto.toClassId },
      include: {
        fromClass: { select: { id: true, name: true, section: true } },
        toClass: { select: { id: true, name: true, section: true } },
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_PROGRESSION_SET',
      entityType: 'ClassProgression',
      entityId: progression.id,
      entityName: `${progression.fromClass.name} → ${progression.toClass.name}`,
      metadata: { fromClassId: classId, toClassId: dto.toClassId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return progression;
  }

  // ─── Remove progression ───────────────────────────────────────────────────────
  async removeProgression(
    orgId: string,
    classId: string,
    userId: string,
    req?: any,
  ) {
    await this.resolveClass(orgId, classId);

    const progression = await this.prisma.classProgression.findUnique({
      where: { orgId_fromClassId: { orgId, fromClassId: classId } },
    });

    if (!progression) {
      throw new NotFoundException('No progression rule found for this class');
    }

    await this.prisma.classProgression.delete({
      where: { orgId_fromClassId: { orgId, fromClassId: classId } },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_CLASS_PROGRESSION_REMOVED',
      entityType: 'ClassProgression',
      entityId: progression.id,
      entityName: classId,
      metadata: { classId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  // ─── Helper: resolve class for other services ─────────────────────────────────
  async resolveClassById(orgId: string, classId: string) {
    return this.resolveClass(orgId, classId);
  }
}