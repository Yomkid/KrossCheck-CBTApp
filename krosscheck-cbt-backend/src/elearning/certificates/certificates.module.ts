import { Module } from '@nestjs/common';
import { CertificateController } from './certificates.controller';
import { CertificateService } from './certificates.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CertificateController],
  providers: [CertificateService],
  exports: [CertificateService],
})
export class CertificatesModule {}