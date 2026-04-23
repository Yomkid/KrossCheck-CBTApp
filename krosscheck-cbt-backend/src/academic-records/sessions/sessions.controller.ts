import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { SessionsService } from './sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { QuerySessionsDto } from './dto/query-sessions.dto';

@ApiTags('Academic Sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  // 📌 List sessions
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get()
  @ApiOperation({ summary: 'List all academic sessions for an org' })
  async list(@Param('orgId') orgId: string, @Query() query: QuerySessionsDto) {
    return this.sessions.list(orgId, query);
  }

  // 📌 Get single session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get(':sessionId')
  @ApiOperation({ summary: 'Get a single academic session with its terms' })
  async getOne(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.sessions.getOne(orgId, sessionId);
  }

  // 📌 Create session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_CREATE')
  @Post()
  @ApiOperation({ summary: 'Create a new academic session' })
  async create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateSessionDto,
    @Req() req: any,
  ) {
    return this.sessions.create(orgId, req.user.id, dto, req);
  }

  // 📌 Update session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':sessionId')
  @ApiOperation({ summary: 'Update an academic session' })
  async update(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Body() dto: UpdateSessionDto,
    @Req() req: any,
  ) {
    return this.sessions.update(orgId, sessionId, req.user.id, dto, req);
  }

  // 📌 Set active session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':sessionId/activate')
  @ApiOperation({ summary: 'Set a session as the active session (deactivates others)' })
  async activate(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Req() req: any,
  ) {
    return this.sessions.activate(orgId, sessionId, req.user.id, req);
  }

  // 📌 Delete session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_DELETE')
  @Delete(':sessionId')
  @ApiOperation({ summary: 'Delete an academic session (only if no enrollments exist)' })
  async remove(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Req() req: any,
  ) {
    return this.sessions.remove(orgId, sessionId, req.user.id, req);
  }
}