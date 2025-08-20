import { Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { CategoriesModule } from './categories/categories.module';
import { VersionsModule } from './versions/versions.module';
import { AttachmentsModule } from './attachments/attachments.module';

@Module({
  controllers: [ContentController],
  providers: [ContentService],
  imports: [CategoriesModule, VersionsModule, AttachmentsModule]
})
export class ContentModule {}
