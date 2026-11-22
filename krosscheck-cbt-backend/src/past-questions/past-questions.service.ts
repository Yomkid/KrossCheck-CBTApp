import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PastQuestionStatus, Prisma } from '@prisma/client';
import slugify from 'slugify';
import { PrismaService } from '../prisma/prisma.service';
import { UploadsService } from '../uploads/uploads.service';
import {
  AdminQueryPastQuestionsDto,
  CreatePastQuestionDto,
  QueryPastQuestionsDto,
  ReportPastQuestionDto,
  ReviewPastQuestionDto,
} from './dto/past-question.dto';

const publicInclude = {
  upload: { select: { id: true, filename: true, mimetype: true, size: true } },
  uploadedBy: { select: { id: true, firstName: true, lastName: true } },
  _count: { select: { solutionRequests: true, reports: true } },
} satisfies Prisma.PastQuestionInclude;

@Injectable()
export class PastQuestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploads: UploadsService,
  ) {}

  private publishedWhere(
    query: QueryPastQuestionsDto,
  ): Prisma.PastQuestionWhereInput {
    const search = query.search?.trim();
    return {
      status: PastQuestionStatus.APPROVED,
      ...(query.institution && {
        institution: { equals: query.institution, mode: 'insensitive' },
      }),
      ...(query.department && {
        department: { equals: query.department, mode: 'insensitive' },
      }),
      ...(query.programme && {
        programme: { equals: query.programme, mode: 'insensitive' },
      }),
      ...(query.level && {
        level: { equals: query.level, mode: 'insensitive' },
      }),
      ...(query.courseCode && {
        courseCode: { equals: query.courseCode, mode: 'insensitive' },
      }),
      ...(query.courseTitle && {
        courseTitle: { equals: query.courseTitle, mode: 'insensitive' },
      }),
      ...(query.semester && { semester: query.semester }),
      ...(query.examinationYear && { examinationYear: query.examinationYear }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { institution: { contains: search, mode: 'insensitive' } },
          { department: { contains: search, mode: 'insensitive' } },
          { courseCode: { contains: search, mode: 'insensitive' } },
          { courseTitle: { contains: search, mode: 'insensitive' } },
          { tags: { has: search.toLowerCase() } },
        ],
      }),
    };
  }

  private serialize(item: any) {
    return {
      id: item.id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      institution: item.institution,
      school: item.school,
      department: item.department,
      programme: item.programme,
      level: item.level,
      semester: item.semester,
      courseCode: item.courseCode,
      courseTitle: item.courseTitle,
      academicSession: item.academicSession,
      examinationYear: item.examinationYear,
      examinationType: item.examinationType,
      tags: item.tags,
      status: item.status,
      questionFileSize: item.upload?.size ?? 0,
      filename: item.upload?.filename,
      uploadedBy:
        [item.uploadedBy?.firstName, item.uploadedBy?.lastName]
          .filter(Boolean)
          .join(' ') || 'KrossCheck contributor',
      uploadedById: item.uploadedById,
      downloadCount: item.downloadCount,
      solutionRequestCount: item.solutionRequestCount,
      reviewNote: item.reviewNote,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      publishedAt: item.publishedAt,
    };
  }

  async listPublished(query: QueryPastQuestionsDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;
    const where = this.publishedWhere(query);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.pastQuestion.findMany({
        where,
        include: publicInclude,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.pastQuestion.count({ where }),
    ]);
    return {
      items: items.map((item) => this.serialize(item)),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async getPublished(idOrSlug: string) {
    const item = await this.prisma.pastQuestion.findFirst({
      where: {
        status: PastQuestionStatus.APPROVED,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: publicInclude,
    });
    if (!item) throw new NotFoundException('Past question not found');
    return this.serialize(item);
  }

  async getFilters() {
    const items = await this.prisma.pastQuestion.findMany({
      where: { status: PastQuestionStatus.APPROVED },
      select: {
        institution: true,
        department: true,
        programme: true,
        level: true,
        courseCode: true,
        examinationYear: true,
      },
      orderBy: { publishedAt: 'desc' },
    });
    const unique = (values: (string | number | null)[]) => [
      ...new Set(values.filter((value) => value !== null && value !== '')),
    ];
    return {
      institutions: unique(items.map((item) => item.institution)),
      departments: unique(items.map((item) => item.department)),
      programmes: unique(items.map((item) => item.programme)),
      levels: unique(items.map((item) => item.level)),
      courseCodes: unique(items.map((item) => item.courseCode)),
      years: unique(items.map((item) => item.examinationYear)).sort(
        (a: any, b: any) => b - a,
      ),
    };
  }

  async submit(
    userId: string,
    dto: CreatePastQuestionDto,
    file: Express.Multer.File,
    req?: any,
  ) {    if (
      !file?.buffer ||
      file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
    ) {
      throw new BadRequestException('The uploaded file is not a valid PDF');
    }

    const membership = await this.prisma.membership.findFirst({
      where: { userId, status: 'ACTIVE' },
      orderBy: { isDefault: 'desc' },
      select: { orgId: true },
    });
    if (!membership)
      throw new BadRequestException(
        'You must belong to an organization before uploading',
      );

    const duplicate = await this.prisma.pastQuestion.findFirst({
      where: {
        institution: { equals: dto.institution, mode: 'insensitive' },
        courseCode: { equals: dto.courseCode, mode: 'insensitive' },
        examinationYear: dto.examinationYear,
        academicSession: dto.academicSession || null,
        status: {
          notIn: [PastQuestionStatus.REJECTED, PastQuestionStatus.ARCHIVED],
        },
      },
      select: { id: true },
    });
    if (duplicate)
      throw new ConflictException(
        'A similar past question has already been submitted',
      );

    const uploaded = await this.uploads.uploadFile(
      membership.orgId,
      userId,
      file,
      req,
    );
    const baseSlug = slugify(
      `${dto.institution}-${dto.courseCode}-${dto.examinationYear}`,
      { lower: true, strict: true },
    );
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    let item: any;

    try {
      item = await this.prisma.pastQuestion.create({
      data: {
        slug,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        institution: dto.institution.trim(),
        school: dto.school,
        department: dto.department,
        programme: dto.programme,
        level: dto.level,
        semester: dto.semester,
        courseCode: dto.courseCode.trim().toUpperCase(),
        courseTitle: dto.courseTitle.trim(),
        academicSession: dto.academicSession,
        examinationYear: dto.examinationYear,
        examinationType: dto.examinationType,
        tags: (dto.tags || [])
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 15),
        uploadId: uploaded.id,
        uploadedById: userId,
        orgId: membership.orgId,
      },
      include: publicInclude,
    });
    } catch (error) {
      // Do not leave an orphaned file if the database record cannot be created.
      try {
        await this.uploads.remove(
          membership.orgId,
          uploaded.id,
          userId,
          req,
        );
      } catch {
        // Preserve the original database error.
      }

      throw error;
    }
    return this.serialize(item);
  }

  async listMine(userId: string, query: AdminQueryPastQuestionsDto) {
    const page = query.page || 1;
    const limit = query.limit || 12;
    const where: Prisma.PastQuestionWhereInput = {
      uploadedById: userId,
      ...(query.status && { status: query.status }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.pastQuestion.findMany({
        where,
        include: publicInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.pastQuestion.count({ where }),
    ]);
    return {
      items: items.map((item) => this.serialize(item)),
      total,
      page,
      limit,
    };
  }

  async requestSolution(pastQuestionId: string, userId: string) {
    const pastQuestion = await this.prisma.pastQuestion.findFirst({
      where: { id: pastQuestionId, status: PastQuestionStatus.APPROVED },
    });
    if (!pastQuestion) throw new NotFoundException('Past question not found');
    const existing = await this.prisma.pastQuestionSolutionRequest.findUnique({
      where: { pastQuestionId_userId: { pastQuestionId, userId } },
    });
    if (existing)
      return {
        requested: true,
        solutionRequestCount: pastQuestion.solutionRequestCount,
      };
    const [, updated] = await this.prisma.$transaction([
      this.prisma.pastQuestionSolutionRequest.create({
        data: { pastQuestionId, userId },
      }),
      this.prisma.pastQuestion.update({
        where: { id: pastQuestionId },
        data: { solutionRequestCount: { increment: 1 } },
      }),
    ]);
    return {
      requested: true,
      solutionRequestCount: updated.solutionRequestCount,
    };
  }

  async report(
    pastQuestionId: string,
    userId: string,
    dto: ReportPastQuestionDto,
  ) {
    const exists = await this.prisma.pastQuestion.count({
      where: { id: pastQuestionId, status: PastQuestionStatus.APPROVED },
    });
    if (!exists) throw new NotFoundException('Past question not found');
    return this.prisma.pastQuestionReport.create({
      data: {
        pastQuestionId,
        userId,
        reason: dto.reason.trim(),
        details: dto.details?.trim(),
      },
      select: { id: true, reason: true, createdAt: true },
    });
  }

  async registerDownload(pastQuestionId: string, userId: string) {
    const item = await this.prisma.pastQuestion.findFirst({
      where: { id: pastQuestionId, status: PastQuestionStatus.APPROVED },
      include: { upload: true },
    });
    if (!item) throw new NotFoundException('Past question not found');
    await this.prisma.$transaction([
      this.prisma.pastQuestionDownload.create({
        data: { pastQuestionId, userId },
      }),
      this.prisma.pastQuestion.update({
        where: { id: pastQuestionId },
        data: { downloadCount: { increment: 1 } },
      }),
    ]);
    const url = await this.uploads.getDownloadUrl(item.upload);
    return { url, filename: item.upload.filename };
  }

  async listForReview(query: AdminQueryPastQuestionsDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const where: Prisma.PastQuestionWhereInput = {
      ...(query.status && { status: query.status }),
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { institution: { contains: query.search, mode: 'insensitive' } },
          { courseCode: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.pastQuestion.findMany({
        where,
        include: publicInclude,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.pastQuestion.count({ where }),
    ]);
    return {
      items: items.map((item) => this.serialize(item)),
      total,
      page,
      limit,
    };
  }

  async review(id: string, reviewerId: string, dto: ReviewPastQuestionDto) {
    if (dto.status === PastQuestionStatus.PENDING_REVIEW) {
      throw new BadRequestException(
        'Choose an approval, correction, rejection, or archive status',
      );
    }
    const statusesRequiringNote: PastQuestionStatus[] = [
      PastQuestionStatus.REJECTED,
      PastQuestionStatus.NEEDS_CORRECTION,
    ];
    if (statusesRequiringNote.includes(dto.status) && !dto.reviewNote?.trim()) {
      throw new BadRequestException(
        'A review note is required for corrections or rejection',
      );
    }
    const existing = await this.prisma.pastQuestion.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Past question not found');
    const item = await this.prisma.pastQuestion.update({
      where: { id },
      data: {
        status: dto.status,
        reviewNote: dto.reviewNote?.trim() || null,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        publishedAt:
          dto.status === PastQuestionStatus.APPROVED
            ? existing.publishedAt || new Date()
            : null,
      },
      include: publicInclude,
    });
    return this.serialize(item);
  }

  async getAdminStats() {
    const grouped = await this.prisma.pastQuestion.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    const stats = Object.fromEntries(
      grouped.map((row) => [row.status, row._count._all]),
    );
    return {
      total: grouped.reduce((sum, row) => sum + row._count._all, 0),
      pending: stats.PENDING_REVIEW || 0,
      approved: stats.APPROVED || 0,
      needsCorrection: stats.NEEDS_CORRECTION || 0,
      rejected: stats.REJECTED || 0,
      archived: stats.ARCHIVED || 0,
      unresolvedReports: await this.prisma.pastQuestionReport.count({
        where: { resolved: false },
      }),
    };
  }
}
