import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { join } from 'path';
import * as fs from 'fs';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class UploadsService {
  private s3: S3Client | null = null;
  private driver = process.env.UPLOAD_DRIVER || 'local';

  constructor(
    private prisma: PrismaService,
    private audit: AuditLogsService,
  ) {
    if (this.driver === 's3') {
      this.s3 = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        },
      });
    }
  }

  async uploadFile(orgId: string, userId: string, file: Express.Multer.File, req?: any) {
    if (!file) throw new BadRequestException('No file provided');
    if (!orgId || !userId) throw new BadRequestException('Missing orgId or userId');

    let filename: string;
    let url: string;

    if (this.driver === 's3' && this.s3) {
      filename = `${orgId}/${Date.now()}-${file.originalname}`;
      await this.s3.send(new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET!,
        Key: filename,
        Body: file.buffer,
        ContentType: file.mimetype,
      }));
      url = filename; // store relative path for S3
    } else {
      const uploadDir = join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      filename = `${Date.now()}-${file.originalname}`;
      fs.writeFileSync(join(uploadDir, filename), file.buffer);

      url = filename; // store relative path
    }

    const created = await this.prisma.upload.create({
      data: {
        orgId,
        createdBy: userId,
        filename: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        url, // store relative path in DB
      },
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'UPLOAD_CREATED',
      entityType: 'Upload',
      entityId: created.id,
      entityName: created.filename,
      metadata: { mimetype: created.mimetype, size: created.size },
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });

    // ✅ Return absolute URL for consistency
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const absoluteUrl = `${baseUrl}/files/${created.url}`; // 👈 Use the stored URL

    return {
      id: created.id,
      filename: created.filename,
      file: { url: absoluteUrl }, // 👈 Absolute URL here too
      mimetype: created.mimetype,
      size: created.size,
      createdAt: created.createdAt,
      createdBy: created.createdBy,
      orgId: created.orgId,
    };
  }


  async remove(orgId: string, uploadId: string, userId: string, req?: any) {
    const upload = await this.prisma.upload.findUnique({ where: { id: uploadId } });
    if (!upload || upload.orgId !== orgId) {
      throw new NotFoundException('Upload not found');
    }

    if (this.driver === 's3' && this.s3 && upload.url.startsWith('http')) {
      const key = upload.url.replace(`${process.env.AWS_S3_BASE_URL}/`, '');
      await this.s3.send(new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET!,
        Key: key,
      }));
    } else {
      const filePath = join(process.cwd(), 'uploads', upload.url.split('/').pop()!);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await this.prisma.upload.delete({ where: { id: uploadId } });

    await this.audit.log({
      orgId,
      userId,
      action: 'UPLOAD_DELETED',
      entityType: 'Upload',
      entityId: upload.id,
      entityName: upload.filename,
      metadata: {},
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

    return uploads.map(u => ({
      ...u,
      file: {
        url: u.url.startsWith('http')
          ? u.url
          : `${process.env.BACKEND_URL || 'http://localhost:5000'}/files/${u.url}`
      },
    }));
  }


  async getById(id: string) {
    return this.prisma.upload.findUnique({ where: { id } });
  }
}
