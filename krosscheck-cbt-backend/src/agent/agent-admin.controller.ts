// src/agent/agent-admin.controller.ts

import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AgentService } from './agent.service';
import { AgentCommissionService } from './agent-commission.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';
import { OrgContextGuard } from 'src/auth/guards/org-context.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApproveAgentDto } from './dto/approve-agent.dto';
import { RejectAgentDto } from './dto/reject-agent.dto';
import { AgentStatus } from '@prisma/client';

@Controller('admin/agents')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class AgentAdminController {
  constructor(
    private agentService: AgentService,
    private commissionService: AgentCommissionService,
  ) {}

  /**
   * Get all agent applications
   */
  @Get('applications')
  async getApplications(
    @Query('status') status?: AgentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.agentService.getApplications({
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  /**
   * Get single application
   */
  @Get('applications/:applicationId')
  async getApplication(@Param('applicationId') applicationId: string) {
    return this.agentService.getApplication(applicationId);
  }

  /**
   * Approve agent application
   */
  @Post('applications/:applicationId/approve')
  @HttpCode(HttpStatus.OK)
  async approveApplication(
    @Param('applicationId') applicationId: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: ApproveAgentDto,
  ) {
    return this.agentService.approveApplication(applicationId, adminId, dto);
  }

  /**
   * Reject agent application
   */
  @Post('applications/:applicationId/reject')
  @HttpCode(HttpStatus.OK)
  async rejectApplication(
    @Param('applicationId') applicationId: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: RejectAgentDto,
  ) {
    return this.agentService.rejectApplication(applicationId, adminId, dto);
  }

  /**
   * Get all agents
   */
  @Get()
  async getAllAgents(
    @Query('status') status?: AgentStatus,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.agentService.getAllAgents({
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  /**
   * Get single agent
   */
  @Get(':agentId')
  async getAgent(@Param('agentId') agentId: string) {
    return this.agentService.getAgent(agentId);
  }

  /**
   * Suspend agent
   */
  @Post(':agentId/suspend')
  @HttpCode(HttpStatus.OK)
  async suspendAgent(
    @Param('agentId') agentId: string,
    @CurrentUser('id') adminId: string,
    @Body('reason') reason: string,
  ) {
    return this.agentService.suspendAgent(agentId, adminId, reason);
  }

  /**
   * Reactivate agent
   */
  @Post(':agentId/reactivate')
  @HttpCode(HttpStatus.OK)
  async reactivateAgent(
    @Param('agentId') agentId: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.agentService.reactivateAgent(agentId, adminId);
  }

  /**
   * Update agent commission rate
   */
  @Patch(':agentId/commission')
  async updateCommission(
    @Param('agentId') agentId: string,
    @CurrentUser('id') adminId: string,
    @Body('commissionRate') commissionRate: number,
  ) {
    return this.agentService.updateAgentCommission(agentId, adminId, commissionRate);
  }

  /**
   * Get top performing agents
   */
  @Get('analytics/top-performers')
  async getTopAgents(
    @Query('limit') limit?: number,
    @Query('period') period?: 'month' | 'year',
  ) {
    return this.commissionService.getTopAgents(
      limit ? Number(limit) : undefined,
      period,
    );
  }
}