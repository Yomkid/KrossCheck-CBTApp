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

    let url: string;
    let key: string;

    if (this.driver === 's3' && this.s3) {
      key = `${orgId}/${Date.now()}-${file.originalname}`;
      await this.s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET!,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
      url = `${process.env.AWS_S3_BASE_URL}/${key}`;
    } else {
      // fallback: local storage
      const uploadDir = join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const filename = `${Date.now()}-${file.originalname}`;
      const filePath = join(uploadDir, filename);
      fs.writeFileSync(filePath, file.buffer);
      key = filename;
      url = `/uploads/${filename}`;
    }

    const created = await this.prisma.upload.create({
      data: {
        orgId,
        createdBy: userId, // 👈 use createdBy, not userId
        filename: file.originalname,
        mimetype: file.mimetype, // 👈 also fix naming (lowercase)
        size: file.size,
        url,
      },
    });


    await this.audit.log({
      orgId,
      userId,
      action: 'UPLOAD_CREATED',
      entityType: 'Upload',
      entityId: created.id,
      entityName: created.filename,
      metadata: { mimetype: created.mimetype, size: created.size }, // 👈 fix here
      ipAddress: req?.ip,
      userAgent: req?.headers?.['user-agent'],
    });


    return created;
  }

  async remove(orgId: string, uploadId: string, userId: string, req?: any) {
    const upload = await this.prisma.upload.findUnique({ where: { id: uploadId } });
    if (!upload || upload.orgId !== orgId) {
      throw new NotFoundException('Upload not found');
    }

    if (this.driver === 's3' && this.s3) {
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
    return this.prisma.upload.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
