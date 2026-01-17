// src/agent/guards/agent.guard.ts

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AgentStatus } from '@prisma/client';

@Injectable()
export class AgentGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Check if user has agent profile
    const agentProfile = await this.prisma.agentProfile.findUnique({
      where: { userId: user.id },
    });

    if (!agentProfile) {
      throw new ForbiddenException('Agent profile not found');
    }

    // Check if agent is approved
    if (agentProfile.status !== AgentStatus.APPROVED) {
      throw new ForbiddenException(
        `Agent access denied. Status: ${agentProfile.status}`
      );
    }

    // Attach agent profile to request
    request.agent = agentProfile;

    return true;
  }
}