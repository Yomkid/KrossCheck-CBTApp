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
  UploadedFiles,
  UseInterceptors,
  UnauthorizedException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { LessonService } from './lessons.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateLessonDto,
  UpdateLessonDto,
  UpdateLessonOrderDto,
  TrackLessonProgressDto,
  LessonFilterDto,
  LessonResponseDto,
  LessonProgressResponseDto,
  BulkLessonUpdateDto,
} from './dto/lesson.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@ApiTags('lessons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/lessons')  // ← Changed to match pattern
export class LessonController {
  constructor(private readonly lessonService: LessonService) { }

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new lesson' })
  @ApiResponse({ status: 201, type: LessonResponseDto })
  @Permissions('lesson:create', 'course:edit')
  async createLesson(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateLessonDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.createLesson(data, userId, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all lessons' })
  @ApiResponse({ status: 200, type: [LessonResponseDto] })
  @Permissions('lesson:read', 'course:view')
  async getLessons(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: LessonFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.getLessons(filter, userId, orgId);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get lesson by ID' })
  @ApiResponse({ status: 200, type: LessonResponseDto })
  @Permissions('lesson:read', 'course:view')
  async getLesson(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.getLesson(id, userId, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update a lesson' })
  @ApiResponse({ status: 200, type: LessonResponseDto })
  @Permissions('lesson:update', 'course:edit')
  async updateLesson(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateLessonDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.updateLesson(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete a lesson' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:delete', 'course:edit')
  async deleteLesson(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.lessonService.deleteLesson(id, orgId);
  }

  // ✅ This route matches: GET /orgs/:orgId/lessons/module/:moduleId
  @Get('module/:moduleId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get lessons for a module' })
  @ApiResponse({ status: 200, type: [LessonResponseDto] })
  @Permissions('lesson:read', 'course:view')
  async getModuleLessons(
    @Param('orgId') orgId: string,  // ← Added
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.getModuleLessons(moduleId, userId, orgId);
  }

  @Put('module/:moduleId/order')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update lesson order in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async updateLessonOrder(
    @Param('orgId') orgId: string,  // ← Added
    @Param('moduleId') moduleId: string,
    @Body() data: UpdateLessonOrderDto,
    @Req() req: any,
  ) {
    return this.lessonService.updateLessonOrder(moduleId, data.lessonIds, orgId);
  }

  @Post(':id/progress')
  @ApiOperation({ summary: 'Track lesson progress' })
  @ApiResponse({ status: 200, type: LessonProgressResponseDto })
  async trackProgress(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @Body() data: TrackLessonProgressDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.trackProgress(lessonId, userId, data);
  }

  @Get(':id/progress')
  @ApiOperation({ summary: 'Get lesson progress' })
  @ApiResponse({ status: 200, type: LessonProgressResponseDto })
  async getProgress(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.getProgress(lessonId, userId);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark lesson as complete' })
  @ApiResponse({ status: 200 })
  async markComplete(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.markComplete(lessonId, userId);
  }

  @Delete(':id/complete')
  @ApiOperation({ summary: 'Unmark lesson as complete' })
  @ApiResponse({ status: 200 })
  async unmarkComplete(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.unmarkComplete(lessonId, userId);
  }

  @Post('bulk-update')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Bulk update lessons' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async bulkUpdate(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: BulkLessonUpdateDto,
    @Req() req: any,
  ) {
    return this.lessonService.bulkUpdate(data, orgId);
  }

  @Post(':id/attachments')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Upload lesson attachments' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'files', maxCount: 10 },
      ],
      {
        storage: diskStorage({
          destination: './uploads/lessons',
          filename: (req, file, cb) => {
            const randomName = uuidv4();
            cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),
        limits: {
          fileSize: 50 * 1024 * 1024, // 50MB
        },
      },
    ),
  )
  @Permissions('lesson:update', 'course:edit')
  async uploadAttachments(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @UploadedFiles() files: { files?: Express.Multer.File[] },
    @Req() req: any,
  ) {
    const fileUrls = files?.files?.map(file => file.path) || [];
    return this.lessonService.addAttachments(lessonId, fileUrls, orgId);
  }

  @Delete(':id/attachments/:attachmentId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete lesson attachment' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async deleteAttachment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') lessonId: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: any,
  ) {
    return this.lessonService.deleteAttachment(lessonId, attachmentId, orgId);
  }

  @Get('course/:courseId/stats')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get lesson statistics for a course' })
  @ApiResponse({ status: 200 })
  @Permissions('course:view_analytics', 'lesson:read')
  async getCourseLessonStats(
    @Param('orgId') orgId: string,  // ← Added
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    return this.lessonService.getCourseLessonStats(courseId, orgId);
  }

}

// Add this new controller
@ApiTags('public-lessons')
@Controller('public/lessons')
export class PublicLessonController {
  constructor(private readonly lessonService: LessonService) { }

  @Get('module/:moduleId')
  @ApiOperation({ summary: 'Get lessons for a public module' })
  async getPublicModuleLessons(
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.lessonService.getPublicModuleLessons(moduleId, userId);
  }

  @Get(':lessonId')
  @ApiOperation({ summary: 'Get a public lesson (preview)' })
  async getPublicLesson(
    @Param('lessonId') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.lessonService.getPublicLesson(lessonId, userId);
  }

  @Post(':lessonId/complete')
  async markCompletePublic(@Param('lessonId') lessonId: string, @Req() req: any) {
    const userId = req.user?.id;
    if (!userId) throw new UnauthorizedException();
    return this.lessonService.markComplete(lessonId, userId);
  }
}