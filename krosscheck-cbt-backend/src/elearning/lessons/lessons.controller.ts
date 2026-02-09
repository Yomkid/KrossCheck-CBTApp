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
@Controller('lessons')
@UseGuards(JwtAuthGuard, OrgContextGuard, PermissionsGuard)
export class LessonController {
  constructor(private readonly lessonService: LessonService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new lesson' })
  @ApiResponse({ status: 201, type: LessonResponseDto })
  @Permissions('lesson:create', 'course:edit')
  async createLesson(
    @Body() data: CreateLessonDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.lessonService.createLesson(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all lessons' })
  @ApiResponse({ status: 200, type: [LessonResponseDto] })
  @Permissions('lesson:read', 'course:view')
  async getLessons(
    @Query() filter: LessonFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.lessonService.getLessons(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get lesson by ID' })
  @ApiResponse({ status: 200, type: LessonResponseDto })
  @Permissions('lesson:read', 'course:view')
  async getLesson(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.lessonService.getLesson(id, userId, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a lesson' })
  @ApiResponse({ status: 200, type: LessonResponseDto })
  @Permissions('lesson:update', 'course:edit')
  async updateLesson(
    @Param('id') id: string,
    @Body() data: UpdateLessonDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.lessonService.updateLesson(id, data, userId, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a lesson' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:delete', 'course:edit')
  async deleteLesson(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.lessonService.deleteLesson(id, orgId);
  }

  @Put('module/:moduleId/order')
  @ApiOperation({ summary: 'Update lesson order in a module' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async updateLessonOrder(
    @Param('moduleId') moduleId: string,
    @Body() data: UpdateLessonOrderDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.lessonService.updateLessonOrder(moduleId, data.lessonIds, orgId);
  }

  @Post(':id/progress')
  @ApiOperation({ summary: 'Track lesson progress' })
  @ApiResponse({ status: 200, type: LessonProgressResponseDto })
  async trackProgress(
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
    @Param('id') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.lessonService.unmarkComplete(lessonId, userId);
  }

  @Post('bulk-update')
  @ApiOperation({ summary: 'Bulk update lessons' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async bulkUpdate(
    @Body() data: BulkLessonUpdateDto,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.lessonService.bulkUpdate(data, orgId);
  }

  @Post(':id/attachments')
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
    @Param('id') lessonId: string,
    @UploadedFiles() files: { files?: Express.Multer.File[] },
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    const fileUrls = files?.files?.map(file => file.path) || [];
    return this.lessonService.addAttachments(lessonId, fileUrls, orgId);
  }

  @Delete(':id/attachments/:attachmentId')
  @ApiOperation({ summary: 'Delete lesson attachment' })
  @ApiResponse({ status: 200 })
  @Permissions('lesson:update', 'course:edit')
  async deleteAttachment(
    @Param('id') lessonId: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.lessonService.deleteAttachment(lessonId, attachmentId, orgId);
  }

  @Get('module/:moduleId')
  @ApiOperation({ summary: 'Get lessons for a module' })
  @ApiResponse({ status: 200, type: [LessonResponseDto] })
  @Permissions('lesson:read', 'course:view')
  async getModuleLessons(
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.lessonService.getModuleLessons(moduleId, userId, orgId);
  }

  @Get('course/:courseId/stats')
  @ApiOperation({ summary: 'Get lesson statistics for a course' })
  @ApiResponse({ status: 200 })
  @Permissions('course:view_analytics', 'lesson:read')
  async getCourseLessonStats(
    @Param('courseId') courseId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.lessonService.getCourseLessonStats(courseId, orgId);
  }
}