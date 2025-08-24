import { Module } from '@nestjs/common';
import { MembersController } from './members.controller';
import { MembershipsService } from './memberships.service';

@Module({
  controllers: [MembersController],
  providers: [MembershipsService]
})
export class MembershipsModule {}
