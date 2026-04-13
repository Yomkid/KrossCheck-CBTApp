// src/content/content.module.ts
import { Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { CategoriesModule } from './categories/categories.module';
import { VersionsModule } from './versions/versions.module';
import { ContentAttachmentsModule } from './attachments/attachments.module';
import { UploadsModule } from '../uploads/uploads.module'; // Import UploadsModule

@Module({
  controllers: [ContentController],
  providers: [ContentService],
  imports: [
    CategoriesModule,
    VersionsModule,
    ContentAttachmentsModule,
    UploadsModule, // Make UploadsService available
  ],
  exports: [ContentService],
})
export class ContentModule {}