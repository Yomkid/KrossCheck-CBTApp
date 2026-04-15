// modules.controller.ts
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
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/modules')  // ← Changed to match course pattern
export class ModuleController {
  constructor(private readonly moduleService: ModuleService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new module' })
  @ApiResponse({ status: 201, type: ModuleResponseDto })
  @Permissions('MODULE_CREATE', 'COURSE_EDIT')  // ← Added COURSE_EDIT for better granularity
  async createModule(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateModuleDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.createModule(data, userId, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all modules' })
  @ApiResponse({ status: 200, type: [ModuleResponseDto] })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getModules(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: ModuleFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.getModules(filter, userId, orgId);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get module by ID' })
  @ApiResponse({ status: 200, type: ModuleResponseDto })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getModule(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.getModule(id, userId, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update a module' })
  @ApiResponse({ status: 200, type: ModuleResponseDto })
  @Permissions('MODULE_UPDATE', 'COURSE_EDIT')
  async updateModule(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateModuleDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.updateModule(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_DELETE', 'COURSE_EDIT')
  async deleteModule(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.moduleService.deleteModule(id, orgId);
  }

  // ✅ This is the route your frontend is calling
  @Get('course/:courseId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get modules for a course' })
  @ApiResponse({ status: 200, type: [ModuleResponseDto] })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getCourseModules(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.getCourseModules(courseId, userId, orgId);
  }

  @Put('course/:courseId/order')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update module order in a course' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_UPDATE', 'COURSE_EDIT')
  async updateModuleOrder(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Body() data: UpdateModuleOrderDto,
    @Req() req: any,
  ) {
    return this.moduleService.updateModuleOrder(courseId, data.moduleIds, orgId);
  }

  @Post('bulk-update')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Bulk update modules' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_UPDATE', 'COURSE_EDIT')
  async bulkUpdate(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: BulkModuleUpdateDto,
    @Req() req: any,
  ) {
    return this.moduleService.bulkUpdate(data, orgId);
  }

  @Get(':id/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get module statistics' })
  @ApiResponse({ status: 200, type: ModuleStatisticsDto })
  @Permissions('MODULE_VIEW_ANALYTICS', 'COURSE_VIEW_ANALYTICS')
  async getModuleStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.moduleService.getModuleStatistics(id, orgId);
  }

  @Get(':id/lessons')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get lessons in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getModuleLessons(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.getModuleLessons(id, userId, orgId);
  }

  @Get(':id/assignments')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get assignments in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getModuleAssignments(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.moduleService.getModuleAssignments(id, userId, orgId);
  }

  @Get(':id/quizzes')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get quizzes in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_READ', 'COURSE_VIEW')
  async getModuleQuizzes(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.moduleService.getModuleQuizzes(id, orgId);
  }

  @Post(':id/publish')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Publish a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_PUBLISH', 'COURSE_EDIT')
  async publishModule(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.moduleService.publishModule(id, orgId);
  }

  @Post(':id/unpublish')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Unpublish a module' })
  @ApiResponse({ status: 200 })
  @Permissions('MODULE_UNPUBLISH', 'COURSE_EDIT')
  async unpublishModule(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.moduleService.unpublishModule(id, orgId);
  }
  
}

// Add this new controller for public modules (no org required)
@ApiTags('public-modules')
@Controller('public/modules')
export class PublicModuleController {
  constructor(private readonly moduleService: ModuleService) {}

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get modules for a public course' })
  @ApiResponse({ status: 200 })
  async getPublicCourseModules(
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.moduleService.getPublicCourseModules(courseId, userId);
  }
}