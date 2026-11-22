import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { LocalStorageDriver } from './local-storage.driver';
import { S3StorageDriver } from './s3-storage.driver';
import { StorageDriver, StorageProviderName } from './storage.types';
import { normalizeStorageKey } from './storage-key.util';

@Injectable()
export class StorageService {
  private readonly drivers: Record<StorageProviderName, StorageDriver>;

  constructor(
    localDriver: LocalStorageDriver,
    s3Driver: S3StorageDriver,
  ) {
    this.drivers = {
      local: localDriver,
      s3: s3Driver,
    };
  }

  getActiveProvider(): StorageProviderName {
    // UPLOAD_DRIVER is retained temporarily for backward compatibility.
    const configured =
      process.env.STORAGE_PROVIDER || process.env.UPLOAD_DRIVER || 'local';

    if (configured === 'local' || configured === 's3') {
      return configured;
    }

    throw new ServiceUnavailableException(
      `Unsupported STORAGE_PROVIDER: ${configured}`,
    );
  }

  private getDriver(provider: string): StorageDriver {
    if (provider !== 'local' && provider !== 's3') {
      throw new InternalServerErrorException(
        `Unsupported stored file provider: ${provider}`,
      );
    }

    return this.drivers[provider];
  }

  async upload(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<StorageProviderName> {
    const provider = this.getActiveProvider();
    await this.drivers[provider].put(normalizeStorageKey(key), body, contentType);
    return provider;
  }

  async delete(provider: string, key: string): Promise<void> {
    await this.getDriver(provider).delete(normalizeStorageKey(key));
  }

  async getReadUrl(provider: string, key: string): Promise<string> {
    return this.getDriver(provider).getReadUrl(normalizeStorageKey(key));
  }

  getLocalPath(provider: string, key: string): string | null {
    return this.getDriver(provider).getLocalPath(normalizeStorageKey(key));
  }
}
