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
import { TermsService } from './terms.service';
import { CreateTermDto } from './dto/create-term.dto';
import { UpdateTermDto } from './dto/update-term.dto';
import { QueryTermsDto } from './dto/query-terms.dto';

@ApiTags('Academic Terms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/sessions/:sessionId/terms')
export class TermsController {
  constructor(private readonly terms: TermsService) {}

  // 📌 List terms in a session
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get()
  @ApiOperation({ summary: 'List all terms in a session' })
  async list(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Query() query: QueryTermsDto,
  ) {
    return this.terms.list(orgId, sessionId, query);
  }

  // 📌 Get single term
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get(':termId')
  @ApiOperation({ summary: 'Get a single term' })
  async getOne(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Param('termId') termId: string,
  ) {
    return this.terms.getOne(orgId, sessionId, termId);
  }

  // 📌 Create term
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_CREATE')
  @Post()
  @ApiOperation({ summary: 'Create a new term inside a session' })
  async create(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Body() dto: CreateTermDto,
    @Req() req: any,
  ) {
    return this.terms.create(orgId, sessionId, req.user.id, dto, req);
  }

  // 📌 Update term
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':termId')
  @ApiOperation({ summary: 'Update a term' })
  async update(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Param('termId') termId: string,
    @Body() dto: UpdateTermDto,
    @Req() req: any,
  ) {
    return this.terms.update(orgId, sessionId, termId, req.user.id, dto, req);
  }

  // 📌 Activate a term
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':termId/activate')
  @ApiOperation({ summary: 'Set a term as the active term (deactivates others in same session)' })
  async activate(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Param('termId') termId: string,
    @Req() req: any,
  ) {
    return this.terms.activate(orgId, sessionId, termId, req.user.id, req);
  }

  // 📌 Delete term
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_DELETE')
  @Delete(':termId')
  @ApiOperation({ summary: 'Delete a term (only if no scores or results exist)' })
  async remove(
    @Param('orgId') orgId: string,
    @Param('sessionId') sessionId: string,
    @Param('termId') termId: string,
    @Req() req: any,
  ) {
    return this.terms.remove(orgId, sessionId, termId, req.user.id, req);
  }
}