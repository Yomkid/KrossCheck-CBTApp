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
import { AssignmentService } from './assignments.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateAssignmentDto,
  UpdateAssignmentDto,
  SubmitAssignmentDto,
  GradeAssignmentDto,
  AssignmentFilterDto,
} from './dto/assignment.dto';
import {
  AssignmentResponseDto,
  AssignmentSubmissionResponseDto,
  AssignmentStatisticsDto,
  StudentPerformanceDto,
} from './dto/response.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@ApiTags('assignments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/assignments')  // ← Changed to match pattern
export class AssignmentController {
  constructor(private readonly assignmentService: AssignmentService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new assignment' })
  @ApiResponse({ status: 201, type: AssignmentResponseDto })
  @Permissions('assignment:create', 'course:edit')
  async createAssignment(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateAssignmentDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.assignmentService.createAssignment(data, userId, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all assignments' })
  @ApiResponse({ status: 200, type: [AssignmentResponseDto] })
  @Permissions('assignment:read', 'course:view')
  async getAssignments(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: AssignmentFilterDto,
    @Req() req: any,
  ) {
    return this.assignmentService.getAssignments(filter, orgId);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get assignment by ID' })
  @ApiResponse({ status: 200, type: AssignmentResponseDto })
  @Permissions('assignment:read', 'course:view')
  async getAssignment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.assignmentService.getAssignment(id, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update an assignment' })
  @ApiResponse({ status: 200, type: AssignmentResponseDto })
  @Permissions('assignment:update', 'course:edit')
  async updateAssignment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateAssignmentDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.assignmentService.updateAssignment(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete an assignment' })
  @ApiResponse({ status: 200, description: 'Assignment deleted successfully' })
  @Permissions('assignment:delete', 'course:edit')
  async deleteAssignment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.assignmentService.deleteAssignment(id, orgId);
  }

  @Post(':id/submit')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Submit assignment' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'files', maxCount: 1 },
      ],
      {
        storage: diskStorage({
          destination: './uploads/assignments',
          filename: (req, file, cb) => {
            const randomName = uuidv4();
            cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),
        limits: {
          fileSize: 10 * 1024 * 1024,
        },
      },
    ),
  )
  @ApiResponse({ status: 201, type: AssignmentSubmissionResponseDto })
  @Permissions('assignment:submit', 'course:enroll')
  async submitAssignment(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') assignmentId: string,
    @Body() data: SubmitAssignmentDto,
    @UploadedFiles() files: { files?: Express.Multer.File[] },
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const fileUrls = files?.files?.map(file => `/uploads/assignments/${file.filename}`) || [];
    
    const submitData: SubmitAssignmentDto = {
      ...data,
      fileUrls: fileUrls.length > 0 ? [fileUrls[0]] : [],
    };

    return this.assignmentService.submitAssignment(
      assignmentId,
      userId,
      submitData,
    );
  }

  @Get(':id/submissions')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all submissions for an assignment' })
  @ApiResponse({ status: 200, type: [AssignmentSubmissionResponseDto] })
  @Permissions('assignment:grade', 'course:instructor')
  async getAssignmentSubmissions(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') assignmentId: string,
    @Req() req: any,
  ) {
    return this.assignmentService.getAssignmentSubmissions(assignmentId, orgId);
  }

  @Get('submissions/:submissionId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get submission by ID' })
  @ApiResponse({ status: 200, type: AssignmentSubmissionResponseDto })
  @Permissions('assignment:read', 'course:view')
  async getSubmission(
    @Param('orgId') orgId: string,  // ← Added
    @Param('submissionId') submissionId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.assignmentService.getSubmission(submissionId, userId);
  }

  @Put('submissions/:submissionId/grade')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Grade an assignment submission' })
  @ApiResponse({ status: 200, type: AssignmentSubmissionResponseDto })
  @Permissions('assignment:grade', 'course:instructor')
  async gradeSubmission(
    @Param('orgId') orgId: string,  // ← Added
    @Param('submissionId') submissionId: string,
    @Body() data: GradeAssignmentDto,
    @Req() req: any,
  ) {
    const graderId = req.user.id;
    return this.assignmentService.gradeSubmission(submissionId, data, graderId);
  }

  @Get('module/:moduleId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get assignments for a module' })
  @ApiResponse({ status: 200, type: [AssignmentResponseDto] })
  @Permissions('assignment:read', 'course:view')
  async getModuleAssignments(
    @Param('orgId') orgId: string,  // ← Added
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.assignmentService.getModuleAssignments(moduleId, userId, orgId);
  }

  @Get('student/submissions')
  @ApiOperation({ summary: 'Get student submissions' })
  @ApiResponse({ status: 200, type: [AssignmentSubmissionResponseDto] })
  async getStudentSubmissions(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
    @Query('courseId') courseId?: string,
  ) {
    const userId = req.user.id;
    return this.assignmentService.getStudentSubmissions(userId, courseId);
  }

  @Get(':id/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get assignment statistics' })
  @ApiResponse({ status: 200, type: AssignmentStatisticsDto })
  @Permissions('assignment:read', 'course:instructor')
  async getAssignmentStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') assignmentId: string,
    @Req() req: any,
  ) {
    return this.assignmentService.getAssignmentStatistics(assignmentId, orgId);
  }

  @Get('student/performance')
  @ApiOperation({ summary: 'Get student performance' })
  @ApiResponse({ status: 200, type: [StudentPerformanceDto] })
  async getStudentPerformance(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
    @Query('courseId') courseId?: string,
  ) {
    const userId = req.user.id;
    return this.assignmentService.getStudentPerformance(userId, courseId);
  }
}