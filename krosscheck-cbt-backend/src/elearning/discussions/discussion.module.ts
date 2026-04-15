import { Module } from '@nestjs/common';
import { DiscussionController, PublicDiscussionController } from './discussion.controller';
import { DiscussionService } from './discussion.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DiscussionController, PublicDiscussionController],
  providers: [DiscussionService],
  exports: [DiscussionService],
})
export class DiscussionsModule {}