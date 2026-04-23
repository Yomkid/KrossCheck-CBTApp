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
import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { QueryClassesDto } from './dto/query-classes.dto';
import { AssignSubjectDto } from './dto/assign-subject.dto';
import { SetProgressionDto } from './dto/set-progression.dto';

@ApiTags('Academic Classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/academic-records/classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  // 📌 List classes
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get()
  @ApiOperation({ summary: 'List all classes in an org' })
  async list(
    @Param('orgId') orgId: string,
    @Query() query: QueryClassesDto,
  ) {
    return this.classes.list(orgId, query);
  }

  // 📌 Get single class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get(':classId')
  @ApiOperation({ summary: 'Get a single class with its subjects and assigned teachers' })
  async getOne(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
  ) {
    return this.classes.getOne(orgId, classId);
  }

  // 📌 Create class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_CREATE')
  @Post()
  @ApiOperation({ summary: 'Create a new class' })
  async create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateClassDto,
    @Req() req: any,
  ) {
    return this.classes.create(orgId, req.user.id, dto, req);
  }

  // 📌 Update class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':classId')
  @ApiOperation({ summary: 'Update a class' })
  async update(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Body() dto: UpdateClassDto,
    @Req() req: any,
  ) {
    return this.classes.update(orgId, classId, req.user.id, dto, req);
  }

  // 📌 Delete class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_DELETE')
  @Delete(':classId')
  @ApiOperation({ summary: 'Delete a class (only if no students enrolled)' })
  async remove(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Req() req: any,
  ) {
    return this.classes.remove(orgId, classId, req.user.id, req);
  }

  // ─── Class Subjects ────────────────────────────────────────────────────────

  // 📌 List subjects assigned to a class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get(':classId/subjects')
  @ApiOperation({ summary: 'List all subjects assigned to a class' })
  async listSubjects(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
  ) {
    return this.classes.listSubjects(orgId, classId);
  }

  // 📌 Assign a subject to a class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Post(':classId/subjects')
  @ApiOperation({ summary: 'Assign a subject to a class with an optional teacher' })
  async assignSubject(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Body() dto: AssignSubjectDto,
    @Req() req: any,
  ) {
    return this.classes.assignSubject(orgId, classId, req.user.id, dto, req);
  }

  // 📌 Update subject assignment (e.g. change teacher)
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Patch(':classId/subjects/:classSubjectId')
  @ApiOperation({ summary: 'Update a subject assignment — e.g. reassign teacher' })
  async updateSubjectAssignment(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Param('classSubjectId') classSubjectId: string,
    @Body() dto: AssignSubjectDto,
    @Req() req: any,
  ) {
    return this.classes.updateSubjectAssignment(
      orgId,
      classId,
      classSubjectId,
      req.user.id,
      dto,
      req,
    );
  }

  // 📌 Remove a subject from a class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Delete(':classId/subjects/:classSubjectId')
  @ApiOperation({ summary: 'Remove a subject from a class (only if no scores recorded)' })
  async removeSubject(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Param('classSubjectId') classSubjectId: string,
    @Req() req: any,
  ) {
    return this.classes.removeSubject(
      orgId,
      classId,
      classSubjectId,
      req.user.id,
      req,
    );
  }

  // ─── Class Progressions ────────────────────────────────────────────────────

  // 📌 Get progression map for the org
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_READ')
  @Get('progressions/map')
  @ApiOperation({ summary: 'Get the full class promotion progression map for this org' })
  async getProgressionMap(@Param('orgId') orgId: string) {
    return this.classes.getProgressionMap(orgId);
  }

  // 📌 Set progression for a class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Post(':classId/progression')
  @ApiOperation({ summary: 'Set the next class a student is promoted to from this class' })
  async setProgression(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Body() dto: SetProgressionDto,
    @Req() req: any,
  ) {
    return this.classes.setProgression(orgId, classId, req.user.id, dto, req);
  }

  // 📌 Remove progression from a class
  @UseGuards(PermissionsGuard)
  @Permissions('ACADEMIC_UPDATE')
  @Delete(':classId/progression')
  @ApiOperation({ summary: 'Remove the promotion progression rule from a class' })
  async removeProgression(
    @Param('orgId') orgId: string,
    @Param('classId') classId: string,
    @Req() req: any,
  ) {
    return this.classes.removeProgression(orgId, classId, req.user.id, req);
  }
}