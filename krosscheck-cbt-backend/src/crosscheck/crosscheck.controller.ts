// crosscheck.controller.ts
import { Controller, Post, Body, Req, Get, Param, Query } from '@nestjs/common';
import { RunCrosscheckDto } from './dto/run-crosscheck.dto';
import { PublicService } from './public/public.service';
import { EligibilityResponse } from './types/eligibility.types'; // ← named, exportable
import { PrismaService } from '../prisma/prisma.service';
import { JambOlevelConsistencyDto } from './dto/jamb-olevel-consistency.dto';
import { JambOnlyCheckDto } from './dto/jamb-only-check.dto';
import { OlevelOnlyCheckDto } from './dto/olevel-only-check.dto';
import { ScoreBasedSearchDto } from './dto/score-based-search.dto';


@Controller('crosscheck')
export class CrosscheckController {
  constructor(
    private readonly publicService: PublicService,
    private readonly prisma: PrismaService) { }

  @Get('results/:id')
  getCrosscheckResult(@Param('id') id: string) {
    return this.publicService.getCrosscheckResult(id);
  }

  @Post('run')
  run(@Req() req, @Body() dto: RunCrosscheckDto): Promise<EligibilityResponse> {
    return this.publicService.checkEligibility({
      profileId: dto.profileId,
      courseId: dto.courseId,
      schoolId: dto.schoolId,
      admissionYearId: dto.admissionYearId,
    });
  }

  // Add this endpoint for history
  @Get('history')
  async getHistory(
    @Req() req,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    const pageNum = parseInt(page || '1');
    const limitNum = parseInt(limit || '10');
    const skip = (pageNum - 1) * limitNum;

    const where: any = { userId };

    if (search) {
      where.OR = [
        { course: { name: { contains: search, mode: 'insensitive' } } },
        { school: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.crosscheckRequest.findMany({
        where,
        include: {
          course: true,
          school: true,
          year: true,
          failReasons: true,
        },
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.crosscheckRequest.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    };
  }


  @Post('check/jamb-only')
  async checkJambOnly(@Body() dto: JambOnlyCheckDto) {
    return this.publicService.checkJambOnly(dto);
  }

  @Post('check/olevel-only')
  async checkOlevelOnly(@Body() dto: OlevelOnlyCheckDto) {
    return this.publicService.checkOlevelOnly(dto);
  }

  @Post('check/by-score')
  async findCoursesByScore(@Body() dto: ScoreBasedSearchDto) {
    return this.publicService.findCoursesByScore(dto);
  }

  @Post('check/consistency')
  async checkJambOlevelConsistency(@Body() dto: JambOlevelConsistencyDto) {
    return this.publicService.checkJambOlevelConsistency(dto);
  }

  // /src/crosscheck/crosscheck.controller.ts

  // Add this endpoint
  @Get('schools/:schoolId/cutoffs')
  async getSchoolCutoffs(
    @Param('schoolId') schoolId: string,
    @Query('admissionYearId') admissionYearId?: string,
    @Query('search') search?: string,
    @Query('minScore') minScore?: string,
    @Query('maxScore') maxScore?: string,
  ) {
    return this.publicService.getSchoolCutoffs(
      schoolId,
      admissionYearId,
      search,
      minScore ? parseInt(minScore) : undefined,
      maxScore ? parseInt(maxScore) : undefined,
    );
  }


  // Add this endpoint
@Get('summary')
async getSystemSummary() {
  return this.publicService.getSystemSummary();
}
}