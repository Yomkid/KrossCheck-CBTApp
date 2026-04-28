// /src/crosscheck/controllers/subjects.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SubjectsService } from '../subjects/subjects.service';
import { CreateSubjectDto } from '../dto/create-subject.dto';
import { UpdateSubjectDto } from '../dto/update-subject.dto';
import { QuerySubjectsDto } from '../dto/query-subjects.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@Controller('crosscheck/subjects')
@UseGuards(JwtAuthGuard)
// @Permissions('MANAGE_SUBJECTS')
export class SubjectsController {
  constructor(private readonly subjectsService: SubjectsService) { }

  @Get()
  async list(@Query() query: QuerySubjectsDto) {
    return this.subjectsService.list(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.subjectsService.findOne(id);
  }

  @Post()
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async create(@Body() dto: CreateSubjectDto) {
    return this.subjectsService.create(dto);
  }

  @Put(':id')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSubjectDto,
  ) {
    return this.subjectsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(OrgContextGuard, PermissionsGuard)
  async remove(@Param('id') id: string) {
    return this.subjectsService.remove(id);
  }
}