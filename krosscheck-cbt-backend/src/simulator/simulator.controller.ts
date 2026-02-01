import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    Query,
    Req,
    UseGuards,
    HttpCode,
    HttpStatus,
    ParseUUIDPipe,
    Delete,
    Patch,
    Res
} from '@nestjs/common';

import { Response } from 'express';
import { SimulatorService } from './simulator.service';
import { StartSimulatorDto } from './dto/start-simulator.dto';
// import { SubmitAnswerDto } from './dto/submit-simulator.dto';
import { SubmitAnswerDto } from '../exams/answers/dto/submit-answer.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PrismaService } from 'src/prisma/prisma.service';
import { FlagQuestionDto } from './dto/flag-question.dto';
import { PauseSimulatorDto } from './dto/pause-simulator.dto';
import { CertificateService } from './certificate.service';
// import { Public } from 'generated/prisma/runtime/library';

@ApiTags('simulator')
@Controller('simulator')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SimulatorController {
    constructor(
        private readonly simulatorService: SimulatorService,
        private readonly prisma: PrismaService,
        private readonly certificateService: CertificateService
    ) { }


    // ========== STATIC ROUTES FIRST ==========
    @Post('start')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({
        summary: 'Start a new simulator session',
        description: 'Creates a new simulator session with selected exams and difficulty configuration'
    })
    @ApiResponse({
        status: 201,
        description: 'Simulator session created successfully',
        schema: {
            example: {
                simulatorId: 'uuid',
                attemptId: 'uuid',
                totalQuestions: 50,
                totalPossiblePoints: 50,
                duration: 4500,
                difficultyBreakdown: {
                    EASY: { count: 15, points: 15, percentageByCount: 30 },
                    MEDIUM: { count: 25, points: 25, percentageByCount: 50 },
                    HARD: { count: 10, points: 10, percentageByCount: 20 }
                },
                difficultyMode: 'REALISTIC',
                scoringMethod: 'Original exam points',
                expiresAt: '2026-01-10T12:00:00.000Z',
                isPremium: false,
                instructions: [],
                note: 'Each question uses its original point value from the exam'
            }
        }
    })
    @ApiResponse({ status: 400, description: 'Invalid request data' })
    @ApiResponse({ status: 403, description: 'Access denied - Premium subscription required' })
    @ApiResponse({ status: 409, description: 'Maximum active simulators reached' })
    async start(
        @Req() req,
        @Body() dto: StartSimulatorDto
    ) {
        return this.simulatorService.start(req.user.id, dto, req);
    }

    @Get('active')
    @ApiOperation({
        summary: 'Get user\'s active simulator sessions',
        description: 'Returns all active (in-progress) simulator sessions for the current user'
    })
    @ApiResponse({ status: 200, description: 'Active sessions retrieved successfully' })
    async getActiveSessions(@Req() req) {
        return this.simulatorService.getActiveSessions(req.user.id);
    }

    @Get('history')
    @ApiOperation({
        summary: 'Get simulator history',
        description: 'Returns paginated history of completed simulator sessions'
    })
    @ApiResponse({ status: 200, description: 'History retrieved successfully' })
    async getHistory(
        @Req() req,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('sectorId') sectorId?: string
    ) {
        return this.simulatorService.getHistory(
            req.user.id,
            parseInt(page),
            parseInt(limit),
            sectorId
        );
    }

    @Get('analytics')
    @ApiOperation({
        summary: 'Get user simulator analytics',
        description: 'Returns detailed analytics and performance metrics'
    })
    @ApiResponse({
        status: 200,
        description: 'Analytics retrieved successfully',
        schema: {
            example: {
                stats: {
                    totalSimulators: 15,
                    averageScore: 72.5,
                    highestScore: 95,
                    passes: 12,
                    recentImprovement: 8.5,
                    activeSubscription: null
                },
                recentResults: [],
                subscriptionStatus: 'NONE'
            }
        }
    })
    async getAnalytics(@Req() req) {
        return this.simulatorService.getSimulatorAnalytics(req.user.id);
    }


    @Get('sector/:sectorId/availability')
    @ApiOperation({
        summary: 'Check simulator availability',
        description: 'Checks if user can start a simulator in this sector'
    })
    @ApiResponse({
        status: 200,
        description: 'Availability checked',
        schema: {
            example: {
                canStart: true,
                isPremium: false,
                hasSubscription: false,
                activeSessionsCount: 1,
                maxActiveSessions: 3,
                availableExams: 5,
                reason: null
            }
        }
    })
    async checkAvailability(
        @Req() req,
        @Param('sectorId', ParseUUIDPipe) sectorId: string
    ) {
        return this.simulatorService.checkSimulatorAvailability(
            req.user.id,
            sectorId
        );
    }

    @Get('sector/:sectorId/exams')
    @ApiOperation({
        summary: 'Get available exams for simulator',
        description: 'Returns all exams available in the sector with difficulty info'
    })
    @ApiResponse({ status: 200, description: 'Exams retrieved successfully' })
    async getSectorExams(
        @Param('sectorId', ParseUUIDPipe) sectorId: string
    ) {
        return this.simulatorService.getSectorExams(sectorId);
    }

    @Get('difficulty-presets')
    @ApiOperation({
        summary: 'Get difficulty presets',
        description: 'Returns available difficulty configuration presets'
    })
    @ApiResponse({
        status: 200,
        description: 'Presets retrieved',
        schema: {
            example: {
                REALISTIC: { easy: 30, medium: 50, hard: 20 },
                BALANCED: { easy: 40, medium: 40, hard: 20 },
                CHALLENGING: { easy: 20, medium: 40, hard: 40 },
                EASY_PRACTICE: { easy: 70, medium: 25, hard: 5 }
            }
        }
    })
    async getDifficultyPresets() {
        return this.simulatorService.getDifficultyPresets();
    }


    // Certificate verification endpoint
    @Get('verify-certificate/:id')
    @ApiOperation({
        summary: 'Verify certificate authenticity',
        description: 'Public endpoint to verify certificate via QR code'
    })
    @ApiResponse({
        status: 200,
        description: 'Certificate verification result',
        schema: {
            example: {
                valid: true,
                certificateId: 'ABC123456789',
                studentName: 'John Doe',
                sector: 'JAMB',
                score: 85.5,
                completedAt: '2026-01-13T...'
            }
        }
    })
    async verifyCertificate(@Param('id', ParseUUIDPipe) simulatorId: string) {
        return this.simulatorService.verifyCertificate(simulatorId);
    }


    @Post('start-from-template/:templateId')
    @ApiOperation({
        summary: 'Start simulator from template',
        description: 'Create a simulator session using a pre-configured template'
    })
    @ApiResponse({ status: 201, description: 'Simulator started from template' })
    async startFromTemplate(
        @Req() req,
        @Param('templateId', ParseUUIDPipe) templateId: string
    ) {
        return this.simulatorService.startFromTemplate(templateId, req.user.id, req);
    }

    // ========== DYNAMIC/PARAMETER ROUTES LAST ==========
    @Get(':id')
    @ApiOperation({
        summary: 'Get simulator session details',
        description: 'Returns detailed information about a specific simulator session'
    })
    @ApiResponse({ status: 200, description: 'Session details retrieved' })
    @ApiResponse({ status: 404, description: 'Simulator session not found' })
    async getSession(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getSessionDetails(simulatorId, req.user.id);
    }

    @Get(':id/questions')
    @ApiOperation({
        summary: 'Get simulator questions',
        description: 'Returns all questions for the simulator session with metadata'
    })
    @ApiResponse({
        status: 200,
        description: 'Questions retrieved successfully',
        schema: {
            example: {
                questions: [
                    {
                        id: 'uuid',
                        order: 1,
                        points: 1,
                        text: 'Question text',
                        type: 'MULTIPLE_CHOICE',
                        options: {},
                        difficulty: 'MEDIUM',
                        sourceExam: { id: 'uuid', title: 'Mathematics' }
                    }
                ],
                totalQuestions: 50,
                totalPoints: 50,
                timeRemaining: 4200
            }
        }
    })
    @ApiResponse({ status: 404, description: 'Simulator not found' })
    async getQuestions(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getQuestions(simulatorId, req.user.id);
    }

    @Post(':id/answer')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Submit answer for a question',
        description: 'Submits an answer for a specific question in the simulator'
    })
    @ApiResponse({ status: 200, description: 'Answer submitted successfully' })
    @ApiResponse({ status: 400, description: 'Invalid answer data' })
    @ApiResponse({ status: 404, description: 'Simulator or question not found' })
    async submitAnswer(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Body() dto: SubmitAnswerDto
    ) {
        return this.simulatorService.submitAnswer(
            simulatorId,
            req.user.id,
            dto
        );
    }

    @Post(':id/submit')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Submit simulator session',
        description: 'Completes and scores the simulator session'
    })
    @ApiResponse({
        status: 200,
        description: 'Simulator submitted and scored successfully',
        schema: {
            example: {
                success: true,
                score: 75.5,
                passed: true,
                totalPointsEarned: 38,
                totalPossiblePoints: 50,
                correctAnswers: 38,
                totalQuestions: 50,
                subjectBreakdown: {},
                difficultyBreakdown: {
                    EASY: {
                        correct: 14,
                        total: 15,
                        pointsEarned: 14,
                        pointsPossible: 15,
                        percentage: 93.3,
                        accuracyRate: 93.3
                    }
                },
                timeAnalysis: {
                    totalTime: 2400,
                    averagePerQuestion: 48
                },
                recommendations: [],
                certificateEligible: true,
                canRetry: true
            }
        }
    })
    @ApiResponse({ status: 400, description: 'Simulator already submitted' })
    @ApiResponse({ status: 404, description: 'Simulator not found' })
    async submit(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.submit(simulatorId, req.user.id, req);
    }

    @Get(':id/results')
    @ApiOperation({
        summary: 'Get simulator results',
        description: 'Returns detailed results for a completed simulator session'
    })
    @ApiResponse({ status: 200, description: 'Results retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Results not found' })
    async getResults(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getResults(simulatorId, req.user.id);
    }

    @Post(':id/violation')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Report violation during simulator',
        description: 'Reports a violation (tab switch, window blur, etc.)'
    })
    @ApiResponse({ status: 200, description: 'Violation reported' })
    async reportViolation(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Body() body: { type: string; details?: any }
    ) {
        return this.simulatorService.reportViolation(
            simulatorId,
            req.user.id,
            body.type,
            body.details
        );
    }



    @Delete(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Cancel simulator session',
        description: 'Cancels an in-progress simulator (no submission)'
    })
    @ApiResponse({ status: 200, description: 'Simulator cancelled' })
    @ApiResponse({ status: 400, description: 'Cannot cancel completed simulator' })
    async cancelSimulator(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.cancelSimulator(simulatorId, req.user.id);
    }




    // Add this temporary debug endpoint to the controller

    @Get(':id/debug/questions-raw')
    @ApiOperation({ summary: 'Debug - Show raw simulator questions' })
    async debugSimulatorQuestions(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        const questions = await this.prisma.simulatorQuestion.findMany({
            where: { simulatorSessionId: simulatorId },
            select: {
                id: true,
                questionId: true,
                order: true,
                question: {
                    select: {
                        id: true,
                        text: true
                    }
                }
            },
            orderBy: { order: 'asc' }
        });

        return {
            simulatorId,
            totalQuestions: questions.length,
            questions
        };
    }


    // Add to src/simulator/simulator.controller.ts

    @Post(':id/flag')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Flag/unflag a question for review',
        description: 'Mark a question to review later during the exam'
    })
    @ApiResponse({ status: 200, description: 'Question flagged/unflagged successfully' })
    async flagQuestion(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Body() dto: FlagQuestionDto
    ) {
        return this.simulatorService.flagQuestion(simulatorId, req.user.id, dto);
    }

    @Get(':id/flagged')
    @ApiOperation({
        summary: 'Get all flagged questions',
        description: 'Retrieve list of questions marked for review'
    })
    @ApiResponse({ status: 200, description: 'Flagged questions retrieved' })
    async getFlaggedQuestions(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getFlaggedQuestions(simulatorId, req.user.id);
    }

    // Add to src/simulator/simulator.controller.ts

    @Get(':id/review')
    @ApiOperation({
        summary: 'Review simulator with correct answers',
        description: 'Get all questions with correct answers and explanations after submission'
    })
    @ApiResponse({
        status: 200,
        description: 'Review data retrieved successfully',
        schema: {
            example: {
                simulatorId: 'uuid',
                status: 'COMPLETED',
                score: 75.5,
                totalQuestions: 20,
                questions: [
                    {
                        questionId: 'uuid',
                        order: 1,
                        text: 'Question text',
                        userAnswer: ['A'],
                        correctAnswer: ['B'],
                        isCorrect: false,
                        explanation: 'Explanation text',
                        difficulty: 'MEDIUM',
                        points: 1
                    }
                ]
            }
        }
    })
    @ApiResponse({ status: 400, description: 'Simulator not completed yet' })
    async reviewSimulator(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getReview(simulatorId, req.user.id);
    }

    // Add to simulator.controller.ts

    @Patch(':id/practice-mode')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Toggle practice mode',
        description: 'Enable or disable practice mode for ongoing simulator'
    })
    @ApiResponse({ status: 200, description: 'Practice mode updated' })
    async togglePracticeMode(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Body() body: { practiceMode: boolean }
    ) {
        return this.simulatorService.togglePracticeMode(
            simulatorId,
            req.user.id,
            body.practiceMode
        );
    }


    // Update src/simulator/simulator.controller.ts

    @Post(':id/pause')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Pause simulator session',
        description: 'Pause an active simulator. Time spent while paused will not count.'
    })
    @ApiResponse({ status: 200, description: 'Simulator paused successfully' })
    @ApiResponse({ status: 400, description: 'Cannot pause simulator' })
    async pauseSimulator(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Body() dto: PauseSimulatorDto
    ) {
        return this.simulatorService.pauseSimulator(
            simulatorId,
            req.user.id,
            dto.reason
        );
    }

    @Post(':id/resume')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({
        summary: 'Resume paused simulator',
        description: 'Resume a paused simulator session'
    })
    @ApiResponse({ status: 200, description: 'Simulator resumed successfully' })
    @ApiResponse({ status: 400, description: 'Simulator not paused' })
    async resumeSimulator(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.resumeSimulator(simulatorId, req.user.id);
    }

    @Get(':id/pause-status')
    @ApiOperation({
        summary: 'Get pause/resume status',
        description: 'Check if simulator is paused and get timing information'
    })
    @ApiResponse({ status: 200, description: 'Pause status retrieved' })
    async getPauseStatus(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string
    ) {
        return this.simulatorService.getPauseStatus(simulatorId, req.user.id);
    }


    @Get(':id/certificate')
    @ApiOperation({
        summary: 'Download PDF certificate',
        description: 'Generate and download certificate for completed simulator (requires 70% or above)'
    })
    @ApiResponse({
        status: 200,
        description: 'Certificate generated successfully',
        content: {
            'application/pdf': {
                schema: {
                    type: 'string',
                    format: 'binary'
                }
            }
        }
    })
    @ApiResponse({ status: 400, description: 'Score below 70% or simulator not completed' })
    async downloadCertificate(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Res() res: Response
    ) {
        const pdfBuffer = await this.certificateService.generateCertificate(
            simulatorId,
            req.user.id
        );

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename=certificate-${simulatorId.substring(0, 8)}.pdf`,
            'Content-Length': pdfBuffer.length,
        });

        res.send(pdfBuffer);
    }

    @Get(':id/certificate/preview')
    @ApiOperation({
        summary: 'Preview certificate in browser',
        description: 'View certificate without downloading'
    })
    @ApiResponse({ status: 200, description: 'Certificate preview' })
    async previewCertificate(
        @Req() req,
        @Param('id', ParseUUIDPipe) simulatorId: string,
        @Res() res: Response
    ) {
        const pdfBuffer = await this.certificateService.generateCertificate(
            simulatorId,
            req.user.id
        );

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'inline',
        });

        res.send(pdfBuffer);
    }



}