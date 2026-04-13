// src/content/content.service.ts (Fixed version)
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContentDto, UpdateContentDto, ContentStatus } from './dto/content.dto';
import { VersionsService } from './versions/versions.service';
import { ContentAttachmentsService } from './attachments/attachments.service';
import { UploadsService } from '../uploads/uploads.service';

@Injectable()
export class ContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly versionsService: VersionsService,
    private readonly attachmentsService: ContentAttachmentsService,
    private readonly uploadsService: UploadsService,
  ) { }

  async createContent(data: CreateContentDto, userId: string, orgId: string) {
    let slug = data.slug || this.generateSlug(data.title);

    // Check slug uniqueness
    const existing = await this.prisma.content.findFirst({
      where: { orgId, slug },
    });

    if (existing) {
      throw new BadRequestException(`Content with slug "${slug}" already exists`);
    }

    // Create content
    const content = await this.prisma.content.create({
      data: {
        title: data.title,
        slug,
        description: data.description, // ✅ Now this exists in schema
        body: data.body as any, // Cast to any for Json type
        contentType: data.contentType,
        status: data.status || ContentStatus.DRAFT,
        categoryId: data.categoryId,
        createdBy: userId,
        orgId,
      },
      include: {
        category: true,
      },
    });

    // Create initial version using VersionsService
    await this.versionsService.createVersion(
      content.id,
      content.body,
      userId,
      'Initial version'
    );

    return this.formatResponse(content);
  }

  async getContent(orgId: string, filters?: {
    categoryId?: string;
    status?: ContentStatus;
    search?: string;
    contentType?: string;
  }) {
    const where: any = { orgId };

    if (filters?.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.contentType) {
      where.contentType = filters.contentType;
    }

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const content = await this.prisma.content.findMany({
      where,
      include: {
        category: true,
        attachments: true,
        _count: {
          select: {
            lessons: true,
            versions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return content.map(c => this.formatResponse(c));
  }

  async getContentById(id: string, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: {
        id,
        orgId,
      },
      include: {
        category: true,
        attachments: true,
        versions: {
          orderBy: { version: 'desc' },
          take: 5,
        },
        lessons: {
          include: {
            module: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    return this.formatResponse(content);
  }

  async getContentBySlug(slug: string, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: {
        slug,
        orgId,
        status: ContentStatus.PUBLISHED,
      },
      include: {
        category: true,
        attachments: true,
      },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    return this.formatResponse(content);
  }

  async updateContent(id: string, data: UpdateContentDto, userId: string, orgId: string) {
    const existing = await this.prisma.content.findFirst({
      where: { id, orgId },
    });

    if (!existing) {
      throw new NotFoundException('Content not found');
    }

    // If slug is being updated, check uniqueness
    if (data.slug && data.slug !== existing.slug) {
      const slugExists = await this.prisma.content.findFirst({
        where: {
          orgId,
          slug: data.slug,
          id: { not: id },
        },
      });

      if (slugExists) {
        throw new BadRequestException(`Content with slug "${data.slug}" already exists`);
      }
    }

    // Create version if body changed
    if (data.body && JSON.stringify(data.body) !== JSON.stringify(existing.body)) {
      await this.versionsService.createVersion(id, data.body, userId, 'Updated content');
    }

    // Update content
    const updated = await this.prisma.content.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        description: data.description, // ✅ Now exists
        body: data.body as any,
        categoryId: data.categoryId,
        status: data.status,
        updatedBy: userId,
        ...(data.status === ContentStatus.PUBLISHED && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
      include: {
        category: true,
        attachments: true,
      },
    });

    return this.formatResponse(updated);
  }

  async deleteContent(id: string, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: { id, orgId },
      include: {
        lessons: true,
      },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Check if content is used in lessons
    if (content.lessons.length > 0) {
      // Soft delete - just change status
      await this.prisma.content.update({
        where: { id },
        data: { status: ContentStatus.ARCHIVED },
      });
      return { message: 'Content archived successfully' };
    }

    // Hard delete if not used
    await this.prisma.content.delete({ where: { id } });
    return { message: 'Content deleted successfully' };
  }

  // Delegate to versions service
  async getVersions(contentId: string, orgId: string) {
    return this.versionsService.getVersions(contentId, orgId);
  }

  async restoreVersion(contentId: string, versionNumber: number, userId: string, orgId: string) {
    return this.versionsService.restoreVersion(contentId, versionNumber, userId, orgId);
  }

  // Delegate to attachments service
  async addAttachment(
    contentId: string,
    file: Express.Multer.File,
    userId: string,
    orgId: string,
    req?: any
  ) {
    return this.attachmentsService.addAttachment(contentId, file, userId, orgId, req);
  }

  async getAttachments(contentId: string, orgId: string) {
    return this.attachmentsService.getAttachments(contentId, orgId);
  }

  async deleteAttachment(
    attachmentId: string,
    contentId: string,
    orgId: string,
    userId: string,
    req?: any
  ) {
    return this.attachmentsService.deleteAttachment(attachmentId, contentId, orgId, userId, req);
  }

  async uploadFeaturedImage(
    contentId: string,
    file: Express.Multer.File,
    userId: string,
    orgId: string,
    req?: any,
  ) {
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Upload using existing service
    const uploaded = await this.uploadsService.uploadFile(orgId, userId, file, req);

    // ✅ Fix: Get URL from nested structure
    const imageUrl = uploaded.file?.url;

    // Update content with featured image URL
    await this.prisma.content.update({
      where: { id: contentId },
      data: {
        featuredImage: imageUrl,
      },
    });

    return { featuredImage: imageUrl };
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // src/content/content.service.ts - Update formatResponse

  private formatResponse(content: any) {
    // Log what we're receiving
    console.log('formatResponse - body type:', typeof content.body);
    console.log('formatResponse - is string:', typeof content.body === 'string');
    if (typeof content.body === 'string') {
      console.log('formatResponse - string preview:', content.body.substring(0, 200));
    }

    // If body is already an object, return as is
    if (typeof content.body === 'object' && content.body !== null) {
      return {
        ...content,
        body: content.body
      };
    }

    // If body is a string, try to parse as JSON
    if (typeof content.body === 'string') {
      // Check if it looks like EditorJS JSON (has "blocks" key)
      if (content.body.includes('"blocks"') || content.body.includes('{')) {
        try {
          const parsed = JSON.parse(content.body);
          console.log('formatResponse - successfully parsed JSON');
          return {
            ...content,
            body: parsed
          };
        } catch (e) {
          console.log('formatResponse - failed to parse JSON, keeping as string');
          return {
            ...content,
            body: content.body
          };
        }
      }

      // It's likely HTML or plain text
      return {
        ...content,
        body: content.body
      };
    }

    return content;
  }
}