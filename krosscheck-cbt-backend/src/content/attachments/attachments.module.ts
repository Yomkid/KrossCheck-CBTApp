// src/content/attachments/attachments.module.ts
import { Module } from '@nestjs/common';
import { ContentAttachmentsController } from './attachments.controller';
import { ContentAttachmentsService } from './attachments.service';
import { UploadsModule } from '../../uploads/uploads.module'; // Import UploadsModule

@Module({
  imports: [UploadsModule], // Import to use UploadsService
  controllers: [ContentAttachmentsController],
  providers: [ContentAttachmentsService],
  exports: [ContentAttachmentsService],
})
export class ContentAttachmentsModule {}