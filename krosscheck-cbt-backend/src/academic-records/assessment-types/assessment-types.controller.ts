import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { AssessmentTypesService } from './assessment-types.service';
import { CreateAssessmentTypeDto } from './dto/create-assessment-type.dto';
import { UpdateAssessmentTypeDto } from './dto/update-assessment-type.dto';

@ApiTags('Assessment Types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/assessment-types')
export class AssessmentTypesController {
  constructor(private readonly assessmentTypes: AssessmentTypesService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get()
  @ApiOperation({ summary: 'List all assessment types for the org' })
  async list(@Param('orgId') orgId: string) {
    return this.assessmentTypes.list(orgId);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get(':typeId')
  @ApiOperation({ summary: 'Get a single assessment type' })
  async getOne(@Param('orgId') orgId: string, @Param('typeId') typeId: string) {
    return this.assessmentTypes.getOne(orgId, typeId);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_CREATE')
  @Post()
  @ApiOperation({ summary: 'Create an assessment type (CA, Exam, Test 1, etc.)' })
  async create(@Param('orgId') orgId: string, @Body() dto: CreateAssessmentTypeDto, @Req() req: any) {
    return this.assessmentTypes.create(orgId, req.user.id, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':typeId')
  @ApiOperation({ summary: 'Update an assessment type' })
  async update(
    @Param('orgId') orgId: string,
    @Param('typeId') typeId: string,
    @Body() dto: UpdateAssessmentTypeDto,
    @Req() req: any,
  ) {
    return this.assessmentTypes.update(orgId, typeId, req.user.id, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_DELETE')
  @Delete(':typeId')
  @ApiOperation({ summary: 'Delete an assessment type (only if no scores recorded)' })
  async remove(@Param('orgId') orgId: string, @Param('typeId') typeId: string, @Req() req: any) {
    return this.assessmentTypes.remove(orgId, typeId, req.user.id, req);
  }
}