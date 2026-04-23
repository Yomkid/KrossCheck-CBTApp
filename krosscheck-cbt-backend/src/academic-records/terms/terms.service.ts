import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { CreateTermDto } from './dto/create-term.dto';
import { UpdateTermDto } from './dto/update-term.dto';
import { QueryTermsDto } from './dto/query-terms.dto';

@Injectable()
export class TermsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) {}

  // ─── Guard helper ────────────────────────────────────────────────────────────
  // Verifies the session exists and belongs to the org
  private async resolveSession(orgId: string, sessionId: string) {
    const session = await this.prisma.academicSession.findUnique({
      where: { id: sessionId },
    });
    if (!session || session.orgId !== orgId) {
      throw new NotFoundException('Academic session not found in this organization');
    }
    return session;
  }

  // ─── List ─────────────────────────────────────────────────────────────────────
  async list(orgId: string, sessionId: string, query: QueryTermsDto) {
    await this.resolveSession(orgId, sessionId);

    const where: any = { sessionId };

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true' || query.isActive === true;
    }

    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }

    const skip = query.skip ? Number(query.skip) : 0;
    const take = query.take ? Number(query.take) : 25;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.academicTerm.findMany({
        where,
        orderBy: { order: 'asc' },
        skip,
        take,
        include: {
          _count: {
            select: {
              scores: true,
              results: true,
              summaries: true,
            },
          },
        },
      }),
      this.prisma.academicTerm.count({ where }),
    ]);

    const transformed = items.map((t) => ({
      ...t,
      scoreCount: t._count.scores,
      resultCount: t._count.results,
      summaryCount: t._count.summaries,
      _count: undefined,
    }));

    return { items: transformed, total };
  }

  // ─── Get one ──────────────────────────────────────────────────────────────────
  async getOne(orgId: string, sessionId: string, termId: string) {
    await this.resolveSession(orgId, sessionId);

    const term = await this.prisma.academicTerm.findUnique({
      where: { id: termId },
      include: {
        session: {
          select: { id: true, name: true, isActive: true },
        },
        _count: {
          select: {
            scores: true,
            results: true,
            summaries: true,
            enrollments: true,
          },
        },
      },
    });

    if (!term || term.sessionId !== sessionId) {
      throw new NotFoundException('Term not found in this session');
    }

    return {
      ...term,
      scoreCount: term._count.scores,
      resultCount: term._count.results,
      summaryCount: term._count.summaries,
      enrollmentCount: term._count.enrollments,
      _count: undefined,
    };
  }

  // ─── Create ───────────────────────────────────────────────────────────────────
  async create(
    orgId: string,
    sessionId: string,
    userId: string,
    dto: CreateTermDto,
    req?: any,
  ) {
    await this.resolveSession(orgId, sessionId);

    // Check for duplicate term name in this session
    const existing = await this.prisma.academicTerm.findUnique({
      where: { sessionId_name: { sessionId, name: dto.name } },
    });

    if (existing) {
      throw new BadRequestException(
        `A term named "${dto.name}" already exists in this session`,
      );
    }

    // Auto-assign order if not provided
    let order = dto.order;
    if (!order) {
      const lastTerm = await this.prisma.academicTerm.findFirst({
        where: { sessionId },
        orderBy: { order: 'desc' },
      });
      order = lastTerm ? lastTerm.order + 1 : 1;
    }

    // If isActive, deactivate others in same session
    if (dto.isActive) {
      await this.prisma.academicTerm.updateMany({
        where: { sessionId, isActive: true },
        data: { isActive: false },
      });
    }

    const created = await this.prisma.academicTerm.create({
      data: {
        sessionId,
        name: dto.name,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        isActive: dto.isActive ?? false,
        order,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_TERM_CREATED',
      entityType: 'AcademicTerm',
      entityId: created.id,
      entityName: created.name,
      metadata: { sessionId, order: created.order },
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
    sessionId: string,
    termId: string,
    userId: string,
    dto: UpdateTermDto,
    req?: any,
  ) {
    await this.resolveSession(orgId, sessionId);

    const term = await this.prisma.academicTerm.findUnique({
      where: { id: termId },
    });

    if (!term || term.sessionId !== sessionId) {
      throw new NotFoundException('Term not found in this session');
    }

    // Check name uniqueness if name is being changed
    if (dto.name && dto.name !== term.name) {
      const existing = await this.prisma.academicTerm.findUnique({
        where: { sessionId_name: { sessionId, name: dto.name } },
      });
      if (existing) {
        throw new BadRequestException(
          `A term named "${dto.name}" already exists in this session`,
        );
      }
    }

    const updated = await this.prisma.academicTerm.update({
      where: { id: termId },
      data: {
        name: dto.name ?? term.name,
        startDate: dto.startDate ? new Date(dto.startDate) : term.startDate,
        endDate: dto.endDate ? new Date(dto.endDate) : term.endDate,
        isActive: dto.isActive ?? term.isActive,
        order: dto.order ?? term.order,
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_TERM_UPDATED',
      entityType: 'AcademicTerm',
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

  // ─── Activate ─────────────────────────────────────────────────────────────────
  async activate(
    orgId: string,
    sessionId: string,
    termId: string,
    userId: string,
    req?: any,
  ) {
    await this.resolveSession(orgId, sessionId);

    const term = await this.prisma.academicTerm.findUnique({
      where: { id: termId },
    });

    if (!term || term.sessionId !== sessionId) {
      throw new NotFoundException('Term not found in this session');
    }

    if (term.isActive) {
      throw new BadRequestException('This term is already active');
    }

    // Deactivate all terms in this session, then activate target — single transaction
    const [, activated] = await this.prisma.$transaction([
      this.prisma.academicTerm.updateMany({
        where: { sessionId, isActive: true },
        data: { isActive: false },
      }),
      this.prisma.academicTerm.update({
        where: { id: termId },
        data: { isActive: true },
      }),
    ]);

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_TERM_ACTIVATED',
      entityType: 'AcademicTerm',
      entityId: activated.id,
      entityName: activated.name,
      metadata: { sessionId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return activated;
  }

  // ─── Delete ───────────────────────────────────────────────────────────────────
  async remove(
    orgId: string,
    sessionId: string,
    termId: string,
    userId: string,
    req?: any,
  ) {
    await this.resolveSession(orgId, sessionId);

    const term = await this.prisma.academicTerm.findUnique({
      where: { id: termId },
      include: {
        _count: {
          select: {
            scores: true,
            results: true,
            summaries: true,
          },
        },
      },
    });

    if (!term || term.sessionId !== sessionId) {
      throw new NotFoundException('Term not found in this session');
    }

    if (term.isActive) {
      throw new BadRequestException('Cannot delete the active term');
    }

    const hasData =
      term._count.scores > 0 ||
      term._count.results > 0 ||
      term._count.summaries > 0;

    if (hasData) {
      throw new BadRequestException(
        'Cannot delete a term that has scores, results, or report cards',
      );
    }

    await this.prisma.academicTerm.delete({ where: { id: termId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'ACADEMIC_TERM_DELETED',
      entityType: 'AcademicTerm',
      entityId: term.id,
      entityName: term.name,
      metadata: { sessionId },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
      notify: false,
      mail: false,
    });

    return { success: true };
  }

  // ─── Helper: resolve active term ─────────────────────────────────────────────
  // Used by scores, results services
  async getActiveTerm(sessionId: string) {
    const term = await this.prisma.academicTerm.findFirst({
      where: { sessionId, isActive: true },
    });

    if (!term) {
      throw new NotFoundException('No active term found in this session');
    }

    return term;
  }

  // ─── Helper: resolve term and verify it belongs to session + org ──────────────
  async resolveTerm(orgId: string, sessionId: string, termId: string) {
    await this.resolveSession(orgId, sessionId);

    const term = await this.prisma.academicTerm.findUnique({
      where: { id: termId },
    });

    if (!term || term.sessionId !== sessionId) {
      throw new NotFoundException('Term not found in this session');
    }

    return term;
  }
}