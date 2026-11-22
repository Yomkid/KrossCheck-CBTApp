import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { StorageDriver } from './storage.types';
import { normalizeStorageKey } from './storage-key.util';

@Injectable()
export class S3StorageDriver implements StorageDriver {
  readonly name = 's3' as const;

  private client: S3Client | null = null;

  private get bucket(): string {
    const bucket = process.env.STORAGE_S3_BUCKET || process.env.AWS_S3_BUCKET;
    if (!bucket) {
      throw new ServiceUnavailableException(
        'S3 storage is selected but STORAGE_S3_BUCKET is not configured',
      );
    }
    return bucket;
  }

  private getClient(): S3Client {
    if (this.client) return this.client;

    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    const endpoint =
      process.env.AWS_ENDPOINT_URL_S3 || process.env.STORAGE_S3_ENDPOINT;

    if (!region || !accessKeyId || !secretAccessKey || !endpoint) {
      throw new ServiceUnavailableException(
        'S3 storage requires AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_ENDPOINT_URL_S3',
      );
    }

    this.client = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });

    return this.client;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    const safeKey = normalizeStorageKey(key);

    try {
      await this.getClient().send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
          Body: body,
          ContentType: contentType || 'application/octet-stream',
        }),
      );
    } catch (error) {
      throw new InternalServerErrorException('Cloud storage upload failed');
    }
  }

  async delete(key: string): Promise<void> {
    const safeKey = normalizeStorageKey(key);

    try {
      await this.getClient().send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        }),
      );
    } catch (error) {
      throw new InternalServerErrorException('Cloud storage deletion failed');
    }
  }

  async getReadUrl(key: string): Promise<string> {
    const safeKey = normalizeStorageKey(key);

    try {
      return await getSignedUrl(
        this.getClient(),
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        }),
        { expiresIn: 900 },
      );
    } catch (error) {
      throw new InternalServerErrorException('Could not create cloud file access URL');
    }
  }

  getLocalPath(_key: string): string | null {
    return null;
  }
}
