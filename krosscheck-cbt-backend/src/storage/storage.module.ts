import { Module } from '@nestjs/common';
import { LocalStorageDriver } from './local-storage.driver';
import { S3StorageDriver } from './s3-storage.driver';
import { StorageService } from './storage.service';

@Module({
  providers: [StorageService, LocalStorageDriver, S3StorageDriver],
  exports: [StorageService],
})
export class StorageModule {}
