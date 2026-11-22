import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { StorageService } from '../storage/storage.service';
import { createUploadKey } from '../storage/storage-key.util';

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogsService,
    private readonly storage: StorageService,
  ) {}

  async uploadFile(
    orgId: string,
    userId: string,
    file: Express.Multer.File,
    req?: any,
  ) {
    if (!file?.buffer) {
      throw new BadRequestException('No file provided or file buffer is unavailable');
    }

    if (!orgId || !userId) {
      throw new BadRequestException('Missing orgId or userId');
    }

    const key = createUploadKey(orgId, file.originalname);
    const provider = await this.storage.upload(
      key,
      file.buffer,
      file.mimetype || 'application/octet-stream',
    );

    let created;

    try {
      created = await this.prisma.upload.create({
        data: {
          orgId,
          createdBy: userId,
          filename: file.originalname,
          mimetype: file.mimetype || 'application/octet-stream',
          size: file.size,
          url: key,
          storageProvider: provider,
        },
      });
    } catch (error) {
      // Avoid leaving an untracked object if the database insert fails.
      try {
        await this.storage.delete(provider, key);
      } catch {
        // Preserve the original database error. Orphan cleanup can retry later.
      }
      throw error;
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'UPLOAD_CREATED',
      entityType: 'Upload',
      entityId: created.id,
      entityName: created.filename,
      metadata: {
        mimetype: created.mimetype,
        size: created.size,
        storageProvider: provider,
      },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });

    const baseUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '');
    const fileUrl = `${baseUrl}/uploads/files/${created.id}`;

    return {
      id: created.id,
      filename: created.filename,
      file: { url: fileUrl },
      url: fileUrl,
      mimetype: created.mimetype,
      size: created.size,
      createdAt: created.createdAt,
      createdBy: created.createdBy,
      orgId: created.orgId,
    };
  }

  async remove(orgId: string, uploadId: string, userId: string, req?: any) {
    const upload = await this.prisma.upload.findUnique({
      where: { id: uploadId },
    });

    if (!upload || upload.orgId !== orgId) {
      throw new NotFoundException('Upload not found');
    }
    const linkedPastQuestion = await this.prisma.pastQuestion.findUnique({
      where: { uploadId },
      select: { id: true },
    });

    if (linkedPastQuestion) {
      throw new BadRequestException(
        'This upload is linked to a past question and cannot be deleted directly',
      );
    }

    // Delete from the provider recorded on this file, not the currently active provider.
    await this.storage.delete(
      upload.storageProvider || 'local',
      upload.url,
    );

    await this.prisma.upload.delete({ where: { id: uploadId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'UPLOAD_DELETED',
      entityType: 'Upload',
      entityId: upload.id,
      entityName: upload.filename,
      metadata: { storageProvider: upload.storageProvider || 'local' },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });

    return { success: true };
  }

  async list(orgId: string) {
    const uploads = await this.prisma.upload.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });

    const baseUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '');

    return uploads.map((upload) => {
      const fileUrl = `${baseUrl}/uploads/files/${upload.id}`;

      return {
        ...upload,
        file: { url: fileUrl },
        url: fileUrl,
      };
    });
  }

  async getById(id: string) {
    const upload = await this.prisma.upload.findUnique({ where: { id } });
    if (!upload) throw new NotFoundException('File not found');
    return upload;
  }

  async getByIdWithPastQuestion(id: string) {
    const upload = await this.prisma.upload.findUnique({
      where: { id },
      include: {
        pastQuestion: {
          select: { status: true },
        },
      },
    });

    if (!upload) throw new NotFoundException('File not found');
    return upload;
  }

  async getDownloadUrl(upload: {
    id: string;
    storageProvider?: string | null;
    url: string;
  }): Promise<string> {
    const provider = upload.storageProvider || 'local';

    // Local files are served through the authenticated uploads endpoint.
    if (provider === 'local') {
      const baseUrl = (
        process.env.BACKEND_URL || 'http://localhost:5000'
      ).replace(/\/+$/, '');

      return `${baseUrl}/uploads/files/${upload.id}`;
    }

    // Cloud files use short-lived signed URLs.
    return this.storage.getReadUrl(provider, upload.url);
  }}

