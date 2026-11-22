import { BadRequestException } from '@nestjs/common';
import { basename, extname } from 'path';
import { randomUUID } from 'crypto';

export function normalizeStorageKey(key: string): string {
  if (!key || typeof key !== 'string') {
    throw new BadRequestException('Invalid storage key');
  }

  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');

  if (
    normalized.includes('\0') ||
    normalized.split('/').some((segment) => !segment || segment === '.' || segment === '..') ||
    /^[a-zA-Z]:/.test(normalized)
  ) {
    throw new BadRequestException('Invalid storage key');
  }

  return normalized;
}

export function createUploadKey(orgId: string, originalName: string): string {
  const safeOrgId = orgId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const extension = extname(basename(originalName)).toLowerCase().replace(/[^a-z0-9.]/g, '');
  return `${safeOrgId}/${randomUUID()}${extension}`;
}
