export type StorageProviderName = 'local' | 's3';

export interface StorageDriver {
  readonly name: StorageProviderName;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  getReadUrl(key: string): Promise<string>;
  getLocalPath(key: string): string | null;
}
