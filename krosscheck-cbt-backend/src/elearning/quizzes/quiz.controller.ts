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
import { QuizService } from './quiz.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../../auth/guards/org-context.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import {
  CreateQuizDto,
  UpdateQuizDto,
  SubmitQuizDto,
  QuizFilterDto,
  QuizResponseDto,
  QuizAttemptResponseDto,
  QuizStatisticsDto,
} from './dto/quiz.dto';

@ApiTags('quizzes')
@ApiBearerAuth()
@Controller('quizzes')
@UseGuards(JwtAuthGuard, OrgContextGuard)
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new quiz' })
  @ApiResponse({ status: 201, type: QuizResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:create', 'course:edit')
  async createQuiz(
    @Body() data: CreateQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.createQuiz(data, userId, orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all quizzes' })
  @ApiResponse({ status: 200, type: [QuizResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:read', 'course:view')
  async getQuizzes(
    @Query() filter: QuizFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.getQuizzes(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quiz by ID' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  async getQuiz(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.getQuiz(id, userId, orgId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a quiz' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:update', 'course:edit')
  async updateQuiz(
    @Param('id') id: string,
    @Body() data: UpdateQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.updateQuiz(id, data, userId, orgId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a quiz' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:delete', 'course:edit')
  async deleteQuiz(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.deleteQuiz(id, orgId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a quiz attempt' })
  @ApiResponse({ status: 201, type: QuizAttemptResponseDto })
  async startQuiz(
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.startQuiz(quizId, userId);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Submit quiz answers' })
  @ApiResponse({ status: 200, type: QuizAttemptResponseDto })
  async submitQuiz(
    @Param('id') quizId: string,
    @Body() data: SubmitQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.submitQuiz(quizId, userId, data.answers);
  }

  @Get(':id/attempts')
  @ApiOperation({ summary: 'Get quiz attempts' })
  @ApiResponse({ status: 200, type: [QuizAttemptResponseDto] })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:view_attempts', 'course:instructor')
  async getQuizAttempts(
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.getQuizAttempts(quizId, orgId);
  }

  @Get('attempts/:attemptId')
  @ApiOperation({ summary: 'Get quiz attempt by ID' })
  @ApiResponse({ status: 200, type: QuizAttemptResponseDto })
  async getQuizAttempt(
    @Param('attemptId') attemptId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getQuizAttempt(attemptId, userId);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get quiz statistics' })
  @ApiResponse({ status: 200, type: QuizStatisticsDto })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:view_statistics', 'course:instructor')
  async getQuizStatistics(
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.getQuizStatistics(quizId, orgId);
  }

  @Get(':id/questions')
  @ApiOperation({ summary: 'Get quiz questions' })
  @ApiResponse({ status: 200 })
  async getQuizQuestions(
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.getQuizQuestions(quizId, userId, orgId);
  }

  @Post(':id/questions')
  @ApiOperation({ summary: 'Add question to quiz' })
  @ApiResponse({ status: 201 })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:update', 'course:edit')
  async addQuestion(
    @Param('id') quizId: string,
    @Body() data: any,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.addQuestion(quizId, data, orgId);
  }

  @Put('questions/:questionId')
  @ApiOperation({ summary: 'Update quiz question' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:update', 'course:edit')
  async updateQuestion(
    @Param('questionId') questionId: string,
    @Body() data: any,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.updateQuestion(questionId, data, orgId);
  }

  @Delete('questions/:questionId')
  @ApiOperation({ summary: 'Delete quiz question' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:update', 'course:edit')
  async deleteQuestion(
    @Param('questionId') questionId: string,
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.deleteQuestion(questionId, orgId);
  }

  @Put('questions/:questionId/order')
  @ApiOperation({ summary: 'Update question order' })
  @ApiResponse({ status: 200 })
  @UseGuards(PermissionsGuard)
  @Permissions('quiz:update', 'course:edit')
  async updateQuestionOrder(
    @Param('questionId') questionId: string,
    @Body() data: { order: number },
    @Req() req: any,
  ) {
    const orgId = req.orgId;
    return this.quizService.updateQuestionOrder(questionId, data.order, orgId);
  }

  @Get('my/attempts')
  @ApiOperation({ summary: 'Get current user quiz attempts' })
  @ApiResponse({ status: 200, type: [QuizAttemptResponseDto] })
  async getMyQuizAttempts(@Req() req: any) {
    const userId = req.user.id;
    return this.quizService.getUserQuizAttempts(userId);
  }

  @Get('module/:moduleId')
  @ApiOperation({ summary: 'Get quizzes for a module' })
  @ApiResponse({ status: 200, type: [QuizResponseDto] })
  async getModuleQuizzes(
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.getModuleQuizzes(moduleId, userId, orgId);
  }

  @Get('lesson/:lessonId')
  @ApiOperation({ summary: 'Get quiz for a lesson' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  async getLessonQuiz(
    @Param('lessonId') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    const orgId = req.orgId;
    return this.quizService.getLessonQuiz(lessonId, userId, orgId);
  }
}