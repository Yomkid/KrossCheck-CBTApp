// src/audit-logs/audit-logs.controller.ts
import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { AuditLogsService, AuditLogOptions } from './audit-logs.service';

@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @Get()
  async getLogs(@Query('limit') limit?: string) {
    const n = limit ? parseInt(limit, 10) : 100;
    return this.auditLogs.findAll(n);
  }

  // Test/create log endpoint — convenient when testing from Postman
  @Post('test')
  async testLog(@Body() body: Partial<AuditLogOptions>) {
    // Minimal validation omitted for brevity
    const opts: AuditLogOptions = {
      action: body.action ?? 'TEST_ACTION',
      entityType: body.entityType ?? 'SYSTEM',
      ...body,
    } as AuditLogOptions;
    return this.auditLogs.log(opts);
  }
}
