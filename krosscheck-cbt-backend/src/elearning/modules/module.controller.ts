import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ModuleService } from './module.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateModuleDto,
  UpdateModuleDto,
  UpdateModuleOrderDto,
  ModuleFilterDto,
  ModuleResponseDto,
  ModuleStatisticsDto,
  BulkModuleUpdateDto,
} from './dto/module.dto';

@ApiTags('modules')
@ApiBearerAuth()
@Controller('modules')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class ModuleController {
  constructor(private readonly moduleService: ModuleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new module' })
  @ApiResponse({ status: 201, type: ModuleResponseDto })
  @Permissions('module:create', 'course:edit')
  async createModule(
    @Body() data: CreateModuleDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.createModule(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all modules' })
  @ApiResponse({ status: 200, type: [ModuleResponseDto] })
  @Permissions('module:read', 'course:view')
  async getModules(
    @Query() filter: ModuleFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.getModules(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get module by ID' })
  @ApiResponse({ status: 200, type: ModuleResponseDto })
  @Permissions('module:read', 'course:view')
  async getModule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.getModule(id, userId, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a module' })
  @ApiResponse({ status: 200, type: ModuleResponseDto })
  @Permissions('module:update', 'course:edit')
  async updateModule(
    @Param('id') id: string,
    @Body() data: UpdateModuleDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.updateModule(id, data, userId, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:delete', 'course:edit')
  async deleteModule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.deleteModule(id, orgId);
  }

  @Put('course/:courseId/order')
  @ApiOperation({ summary: 'Update module order in a course' })
  @ApiResponse({ status: 200 })
  @Permissions('module:update', 'course:edit')
  async updateModuleOrder(
    @Param('courseId') courseId: string,
    @Body() data: UpdateModuleOrderDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.updateModuleOrder(courseId, data.moduleIds, orgId);
  }

  @Post('bulk-update')
  @ApiOperation({ summary: 'Bulk update modules' })
  @ApiResponse({ status: 200 })
  @Permissions('module:update', 'course:edit')
  async bulkUpdate(
    @Body() data: BulkModuleUpdateDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.bulkUpdate(data, orgId);
  }

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get modules for a course' })
  @ApiResponse({ status: 200, type: [ModuleResponseDto] })
  @Permissions('module:read', 'course:view')
  async getCourseModules(
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.getCourseModules(courseId, userId, orgId);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get module statistics' })
  @ApiResponse({ status: 200, type: ModuleStatisticsDto })
  @Permissions('module:view_analytics', 'course:view_analytics')
  async getModuleStatistics(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.getModuleStatistics(id, orgId);
  }

  @Get(':id/lessons')
  @ApiOperation({ summary: 'Get lessons in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:read', 'course:view')
  async getModuleLessons(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.getModuleLessons(id, userId, orgId);
  }

  @Get(':id/assignments')
  @ApiOperation({ summary: 'Get assignments in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:read', 'course:view')
  async getModuleAssignments(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.moduleService.getModuleAssignments(id, userId, orgId);
  }

  @Get(':id/quizzes')
  @ApiOperation({ summary: 'Get quizzes in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:read', 'course:view')
  async getModuleQuizzes(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.getModuleQuizzes(id, orgId);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:publish', 'course:edit')
  async publishModule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.publishModule(id, orgId);
  }

  @Post(':id/unpublish')
  @ApiOperation({ summary: 'Unpublish a module' })
  @ApiResponse({ status: 200 })
  @Permissions('module:publish', 'course:edit')
  async unpublishModule(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.moduleService.unpublishModule(id, orgId);
  }
}