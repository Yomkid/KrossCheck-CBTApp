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
@UseGuards(JwtAuthGuard, OrgContextGuard)  // PermissionsGuard at method level
@Controller('orgs/:orgId/quizzes')  // ← Changed to match pattern
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Create a new quiz' })
  @ApiResponse({ status: 201, type: QuizResponseDto })
  @Permissions('quiz:create', 'course:edit')
  async createQuiz(
    @Param('orgId') orgId: string,  // ← Added
    @Body() data: CreateQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.createQuiz(data, userId, orgId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get all quizzes' })
  @ApiResponse({ status: 200, type: [QuizResponseDto] })
  @Permissions('quiz:read', 'course:view')
  async getQuizzes(
    @Param('orgId') orgId: string,  // ← Added
    @Query() filter: QuizFilterDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getQuizzes(filter, userId, orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quiz by ID' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  async getQuiz(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getQuiz(id, userId, orgId);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update a quiz' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  @Permissions('quiz:update', 'course:edit')
  async updateQuiz(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Body() data: UpdateQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.updateQuiz(id, data, userId, orgId);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete a quiz' })
  @ApiResponse({ status: 200 })
  @Permissions('quiz:delete', 'course:edit')
  async deleteQuiz(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') id: string,
    @Req() req: any,
  ) {
    return this.quizService.deleteQuiz(id, orgId);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a quiz attempt' })
  @ApiResponse({ status: 201, type: QuizAttemptResponseDto })
  async startQuiz(
    @Param('orgId') orgId: string,  // ← Added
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
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') quizId: string,
    @Body() data: SubmitQuizDto,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.submitQuiz(quizId, userId, data.answers);
  }

  @Get(':id/attempts')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get quiz attempts' })
  @ApiResponse({ status: 200, type: [QuizAttemptResponseDto] })
  @Permissions('quiz:view_attempts', 'course:instructor')
  async getQuizAttempts(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    return this.quizService.getQuizAttempts(quizId, orgId);
  }

  @Get('attempts/:attemptId')
  @ApiOperation({ summary: 'Get quiz attempt by ID' })
  @ApiResponse({ status: 200, type: QuizAttemptResponseDto })
  async getQuizAttempt(
    @Param('orgId') orgId: string,  // ← Added
    @Param('attemptId') attemptId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getQuizAttempt(attemptId, userId);
  }

  @Get(':id/statistics')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Get quiz statistics' })
  @ApiResponse({ status: 200, type: QuizStatisticsDto })
  @Permissions('quiz:view_statistics', 'course:instructor')
  async getQuizStatistics(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    return this.quizService.getQuizStatistics(quizId, orgId);
  }

  @Get(':id/questions')
  @ApiOperation({ summary: 'Get quiz questions' })
  @ApiResponse({ status: 200 })
  async getQuizQuestions(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') quizId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getQuizQuestions(quizId, userId, orgId);
  }

  @Post(':id/questions')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Add question to quiz' })
  @ApiResponse({ status: 201 })
  @Permissions('quiz:update', 'course:edit')
  async addQuestion(
    @Param('orgId') orgId: string,  // ← Added
    @Param('id') quizId: string,
    @Body() data: any,
    @Req() req: any,
  ) {
    return this.quizService.addQuestion(quizId, data, orgId);
  }

  @Put('questions/:questionId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update quiz question' })
  @ApiResponse({ status: 200 })
  @Permissions('quiz:update', 'course:edit')
  async updateQuestion(
    @Param('orgId') orgId: string,  // ← Added
    @Param('questionId') questionId: string,
    @Body() data: any,
    @Req() req: any,
  ) {
    return this.quizService.updateQuestion(questionId, data, orgId);
  }

  @Delete('questions/:questionId')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Delete quiz question' })
  @ApiResponse({ status: 200 })
  @Permissions('quiz:update', 'course:edit')
  async deleteQuestion(
    @Param('orgId') orgId: string,  // ← Added
    @Param('questionId') questionId: string,
    @Req() req: any,
  ) {
    return this.quizService.deleteQuestion(questionId, orgId);
  }

  @Put('questions/:questionId/order')
  @UseGuards(PermissionsGuard)
  @ApiOperation({ summary: 'Update question order' })
  @ApiResponse({ status: 200 })
  @Permissions('quiz:update', 'course:edit')
  async updateQuestionOrder(
    @Param('orgId') orgId: string,  // ← Added
    @Param('questionId') questionId: string,
    @Body() data: { order: number },
    @Req() req: any,
  ) {
    return this.quizService.updateQuestionOrder(questionId, data.order, orgId);
  }

  @Get('my/attempts')
  @ApiOperation({ summary: 'Get current user quiz attempts' })
  @ApiResponse({ status: 200, type: [QuizAttemptResponseDto] })
  async getMyQuizAttempts(
    @Param('orgId') orgId: string,  // ← Added
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getUserQuizAttempts(userId);
  }

  @Get('module/:moduleId')
  @ApiOperation({ summary: 'Get quizzes for a module' })
  @ApiResponse({ status: 200, type: [QuizResponseDto] })
  async getModuleQuizzes(
    @Param('orgId') orgId: string,  // ← Added
    @Param('moduleId') moduleId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getModuleQuizzes(moduleId, userId, orgId);
  }

  @Get('lesson/:lessonId')
  @ApiOperation({ summary: 'Get quiz for a lesson' })
  @ApiResponse({ status: 200, type: QuizResponseDto })
  async getLessonQuiz(
    @Param('orgId') orgId: string,  // ← Added
    @Param('lessonId') lessonId: string,
    @Req() req: any,
  ) {
    const userId = req.user.id;
    return this.quizService.getLessonQuiz(lessonId, userId, orgId);
  }
}