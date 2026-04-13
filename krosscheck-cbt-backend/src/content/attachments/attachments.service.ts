// src/content/attachments/attachments.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UploadsService } from '../../uploads/uploads.service';

@Injectable()
export class ContentAttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  /**
   * Add attachment to content
   */
  async addAttachment(
    contentId: string,
    file: Express.Multer.File,
    userId: string,
    orgId: string,
    req?: any,
  ) {
    // Verify content exists and belongs to org
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    // Use existing upload service to handle file
    const uploadedFile = await this.uploadsService.uploadFile(
      orgId,
      userId,
      file,
      req,
    );

    // ✅ Fix: Get URL from nested file object
    const fileUrl = uploadedFile.file.url;

    // Link attachment to content
    const attachment = await this.prisma.attachment.create({
      data: {
        name: uploadedFile.filename,
        url: fileUrl,
        type: uploadedFile.mimetype,
        size: uploadedFile.size,
        contentId,
      },
    });

    return {
      id: attachment.id,
      name: attachment.name,
      url: fileUrl,
      type: attachment.type,
      size: attachment.size,
      uploadedAt: attachment.createdAt,
    };
  }

  /**
   * Get all attachments for content
   */
  async getAttachments(contentId: string, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    const attachments = await this.prisma.attachment.findMany({
      where: { contentId },
      orderBy: { createdAt: 'desc' },
    });

    // Return with resolved URLs
    return attachments.map(att => ({
      ...att,
      url: this.resolveAttachmentUrl(att.url),
    }));
  }

  /**
   * Delete attachment
   */
  async deleteAttachment(
    attachmentId: string,
    contentId: string,
    orgId: string,
    userId: string,
    req?: any,
  ) {
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, contentId },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    // Try to find and delete from uploads service
    try {
      // Extract filename from URL
      const filename = attachment.url.split('/').pop();
      if (filename) {
        const uploadRecord = await this.prisma.upload.findFirst({
          where: { url: { contains: filename } },
        });

        if (uploadRecord) {
          await this.uploadsService.remove(orgId, uploadRecord.id, userId, req);
        }
      }
    } catch (error) {
      console.error('Failed to delete from uploads service:', error);
    }

    // Delete the attachment record
    await this.prisma.attachment.delete({
      where: { id: attachmentId },
    });

    return { message: 'Attachment deleted successfully' };
  }

  /**
   * Bulk add attachments
   */
  async addMultipleAttachments(
    contentId: string,
    files: Express.Multer.File[],
    userId: string,
    orgId: string,
    req?: any,
  ) {
    const results: any[] = [];
    
    for (const file of files) {
      const attachment = await this.addAttachment(contentId, file, userId, orgId, req);
      results.push(attachment);
    }
    
    return results;
  }

  /**
   * Get attachment download URL
   */
  async getDownloadUrl(attachmentId: string, contentId: string, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, contentId },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    return { downloadUrl: this.resolveAttachmentUrl(attachment.url) };
  }

  private resolveAttachmentUrl(url: string): string {
    if (url.startsWith('http')) return url;
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    return `${baseUrl}/files/${url.split('/').pop()}`;
  }
}