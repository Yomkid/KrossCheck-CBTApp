import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { mkdir, unlink, writeFile, access } from 'fs/promises';
import { isAbsolute, resolve, sep } from 'path';
import { StorageDriver } from './storage.types';
import { normalizeStorageKey } from './storage-key.util';

@Injectable()
export class LocalStorageDriver implements StorageDriver {
  readonly name = 'local' as const;

  private readonly rootPath = resolve(
    process.cwd(),
    process.env.STORAGE_LOCAL_DIR || 'uploads',
  );

  private resolveKey(key: string): string {
    const normalized = normalizeStorageKey(key);
    const fullPath = resolve(this.rootPath, normalized);
    const rootWithSeparator = this.rootPath.endsWith(sep)
      ? this.rootPath
      : `${this.rootPath}${sep}`;

    if (fullPath !== this.rootPath && !fullPath.startsWith(rootWithSeparator)) {
      throw new InternalServerErrorException('Storage key resolves outside the storage directory');
    }

    if (isAbsolute(normalized)) {
      throw new InternalServerErrorException('Absolute storage keys are not allowed');
    }

    return fullPath;
  }

  async put(key: string, body: Buffer, _contentType: string): Promise<void> {
    const fullPath = this.resolveKey(key);
    await mkdir(resolve(fullPath, '..'), { recursive: true });
    await writeFile(fullPath, body, { flag: 'wx' });
  }

  async delete(key: string): Promise<void> {
    const fullPath = this.resolveKey(key);

    try {
      await unlink(fullPath);
    } catch (error: any) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  async getReadUrl(_key: string): Promise<string> {
    throw new InternalServerErrorException(
      'Local files are served through the authenticated uploads endpoint',
    );
  }

  getLocalPath(key: string): string {
    return this.resolveKey(key);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolveKey(key));
      return true;
    } catch {
      return false;
    }
  }
}
