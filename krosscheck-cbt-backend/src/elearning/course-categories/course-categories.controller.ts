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
import { CourseCategoriesService } from './course-categories.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import {
  CreateCourseCategoryDto,
  UpdateCourseCategoryDto,
  CategoryFilterDto,
  CourseCategoryResponseDto,
  ReorderCategoriesDto,
  AssignCoursesDto,
} from './dto/category.dto';

@ApiTags('course-categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/course-categories')
export class CourseCategoriesController {
  constructor(private readonly categoriesService: CourseCategoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new course category' })
  @ApiResponse({ status: 201, type: CourseCategoryResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_CREATE')
  async create(
    @Param('orgId') orgId: string,
    @Body() data: CreateCourseCategoryDto,
  ) {
    return this.categoriesService.create(data, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all course categories in organization' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_READ')
  async findAll(
    @Param('orgId') orgId: string,
    @Query() filter: CategoryFilterDto,
  ) {
    return this.categoriesService.findAll(orgId, filter);
  }

  @Get('tree')
  @ApiOperation({ summary: 'Get category tree (hierarchical)' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_READ')
  async getTree(@Param('orgId') orgId: string) {
    return this.categoriesService.getTree(orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get category by ID with courses' })
  @ApiResponse({ status: 200, type: CourseCategoryResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_READ')
  async findOne(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.categoriesService.findOne(id, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a course category' })
  @ApiResponse({ status: 200, type: CourseCategoryResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_UPDATE')
  async update(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
    @Body() data: UpdateCourseCategoryDto,
  ) {
    return this.categoriesService.update(id, data, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a course category' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_DELETE')
  async delete(
    @Param('orgId') orgId: string,
    @Param('id') id: string,
  ) {
    return this.categoriesService.delete(id, orgId);
  }

  @Put('reorder')
  @ApiOperation({ summary: 'Reorder categories' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_UPDATE')
  async reorder(
    @Param('orgId') orgId: string,
    @Body() data: ReorderCategoriesDto,
  ) {
    return this.categoriesService.reorder(data.items, orgId);
  }

  @Post(':id/courses')
  @ApiOperation({ summary: 'Assign courses to a category' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_UPDATE')
  async assignCourses(
    @Param('orgId') orgId: string,
    @Param('id') categoryId: string,
    @Body() data: AssignCoursesDto,
  ) {
    return this.categoriesService.assignCourses(categoryId, data.courseIds, orgId);
  }

  @Delete(':id/courses/:courseId')
  @ApiOperation({ summary: 'Remove a course from a category' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('COURSE_CATEGORY_UPDATE')
  async removeCourse(
    @Param('orgId') orgId: string,
    @Param('id') categoryId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.categoriesService.removeCourse(categoryId, courseId, orgId);
  }
}