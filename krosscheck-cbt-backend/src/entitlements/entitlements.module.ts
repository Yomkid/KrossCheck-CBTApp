import { Module } from '@nestjs/common';
import { EntitlementsService } from './entitlements.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
    imports: [PrismaModule],
    providers: [EntitlementsService],
    exports: [EntitlementsService],
})
export class EntitlementsModule {}