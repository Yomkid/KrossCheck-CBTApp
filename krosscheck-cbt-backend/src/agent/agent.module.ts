// src/agent/agent.module.ts

import { Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentCommissionService } from './agent-commission.service';
import { AgentController } from './agent.controller';
import { AgentAdminController } from './agent-admin.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '../mail/mail.module';

@Module({
    imports: [PrismaModule, MailModule],
    controllers: [AgentController, AgentAdminController],
    providers: [AgentService, AgentCommissionService],
    exports: [AgentService, AgentCommissionService],
})
export class AgentModule { }