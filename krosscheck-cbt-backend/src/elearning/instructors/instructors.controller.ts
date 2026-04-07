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
import { InstructorsService } from './instructors.service';
import {
  AddCourseInstructorDto,
  UpdateCourseInstructorDto,
  SearchOrgMembersDto,
  CourseInstructorResponseDto,
  AvailableRoleDto,
  PaginatedMembersResponseDto,
} from './dto/instructor.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';

@ApiTags('course-instructors')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/courses/:courseId/instructors')
export class CourseInstructorsController {
  constructor(private readonly instructorsService: InstructorsService) {}

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all instructors for a course' })
  @ApiResponse({ status: 200, type: [CourseInstructorResponseDto] })
  @Permissions('COURSE_VIEW', 'COURSE_EDIT')
  async getCourseInstructors(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    return this.instructorsService.getCourseInstructors(courseId, orgId);
  }

  @Get('available-roles')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get available roles that can be assigned to course instructors' })
  @ApiResponse({ status: 200, type: [AvailableRoleDto] })
  @Permissions('COURSE_EDIT')
  async getAvailableRoles(
    @Param('orgId') orgId: string,
    @Req() req: any,
  ) {
    return this.instructorsService.getAvailableRoles(orgId);
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Add an instructor to a course' })
  @ApiResponse({ status: 201, type: CourseInstructorResponseDto })
  @Permissions('COURSE_ADD_INSTRUCTOR', 'COURSE_EDIT')
  async addInstructor(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Body() dto: AddCourseInstructorDto,
    @Req() req: any,
  ) {
    const currentUserId = req.user.id;
    return this.instructorsService.addInstructor(courseId, dto, currentUserId, orgId);
  }

  @Put(':userId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: "Update an instructor's course role" })
  @ApiResponse({ status: 200, type: CourseInstructorResponseDto })
  @Permissions('COURSE_UPDATE_INSTRUCTOR_ROLE', 'COURSE_EDIT')
  async updateInstructorRole(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateCourseInstructorDto,
    @Req() req: any,
  ) {
    return this.instructorsService.updateInstructorRole(courseId, userId, dto, orgId);
  }

  @Delete(':userId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Remove an instructor from a course' })
  @ApiResponse({ status: 200 })
  @Permissions('COURSE_REMOVE_INSTRUCTOR', 'COURSE_EDIT')
  async removeInstructor(
    @Param('orgId') orgId: string,
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
    @Req() req: any,
  ) {
    return this.instructorsService.removeInstructor(courseId, userId, orgId);
  }
}

@ApiTags('org-members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/members')
export class OrgMembersController {
  constructor(private readonly instructorsService: InstructorsService) {}

  @Get('search')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Search organization members (for instructor picker)' })
  @ApiResponse({ status: 200, type: PaginatedMembersResponseDto })
  @Permissions('COURSE_EDIT', 'COURSE_VIEW')
  async searchMembers(
    @Param('orgId') orgId: string,
    @Query() query: SearchOrgMembersDto,
    @Req() req: any,
  ) {
    return this.instructorsService.searchOrgMembers(orgId, query);
  }
}