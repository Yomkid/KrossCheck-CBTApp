// src/agent/decorators/optional-agent.decorator.ts

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extract agent profile if user is an agent, otherwise null
 */
export const OptionalAgent = createParamDecorator(
  async (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    
    // Agent may already be attached by AgentGuard
    if (request.agent) {
      return data ? request.agent[data] : request.agent;
    }

    return null;
  }
);