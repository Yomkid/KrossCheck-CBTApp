import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { JambController } from './jamb.controller';
import { JambService } from './jamb.service';
import { VtpassService } from './vtpass.service';

@Module({
  imports: [HttpModule],
  controllers: [JambController],
  providers: [JambService, VtpassService],
})
export class JambModule {}
