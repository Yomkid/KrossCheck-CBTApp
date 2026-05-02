// /src/crosscheck/crosscheck.controller.ts

import { Controller, Post, Body, Req, Get, Param, Query, UseGuards, UnauthorizedException, NotFoundException, Put, Delete } from '@nestjs/common';
import { Request } from 'express';
import { RunCrosscheckDto } from './dto/run-crosscheck.dto';
import { PublicService } from './public/public.service';
import { EligibilityResponse } from './types/eligibility.types';
import { PrismaService } from '../prisma/prisma.service';
import { JambOlevelConsistencyDto } from './dto/jamb-olevel-consistency.dto';
import { JambOnlyCheckDto } from './dto/jamb-only-check.dto';
import { OlevelOnlyCheckDto } from './dto/olevel-only-check.dto';
import { ScoreBasedSearchDto } from './dto/score-based-search.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CheckEligibilityDto } from './dto/check-eligibility.dto';

// Add this interface
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email?: string;
    sub?: string;
    userId?: string;
  };
}

@Controller('crosscheck')
@UseGuards(JwtAuthGuard)
export class CrosscheckController {
  constructor(
    private readonly publicService: PublicService,
    private readonly prisma: PrismaService,
  ) { }

  // Helper to get user ID from request - throws if not found
  private getUserId(req: AuthenticatedRequest): string {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;

    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return userId;
  }


  // ============================================
  // SECTION 1: EXACT STATIC ROUTES (most specific)
  // ============================================
  @Get('results/:id')
  getCrosscheckResult(@Param('id') id: string) {
    return this.publicService.getCrosscheckResult(id);
  }

  @Get('history')
  async getHistory(
    @Req() req: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = this.getUserId(req);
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

  @Get('summary')
  async getSystemSummary() {
    return this.publicService.getSystemSummary();
  }

  @Get('my-profile')
  async getMyProfile(@Req() req: AuthenticatedRequest) {
    const userId = this.getUserId(req);
    const profile = await this.publicService.getOrCreateUserProfile(userId);
    return profile;
  }

  @Put('my-profile')
  async updateMyProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: {
      fullName?: string;
      jambScore?: number;
      jambYear?: number;
      sittings?: number;
      olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
      jambSubjects?: { subjectId: string; score?: number }[];
    }
  ) {
    const userId = this.getUserId(req);
    const profile = await this.publicService.updateUserProfile(userId, dto);
    return profile;
  }

  @Get('my-profiles')
  async getMyProfiles(@Req() req: AuthenticatedRequest) {
    const userId = this.getUserId(req);

    const profiles = await this.prisma.academicProfile.findMany({
      where: {
        createdByUserId: userId,
        isTemporary: false,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            crosschecks: true,
            olevelResults: true,
            jambSubjects: true,
          },
        },
      },
    });

    return profiles;
  }


  // ============================================
  // SECTION 2: SCHOOL CATEGORIES STATIC ROUTES
  // (MUST come before schools/:id)
  // ============================================

  @Get('schools/categories')
  async getSchoolCategories() {
    return this.publicService.getSchoolCategories();
  }

  @Post('schools/categories')
  async createSchoolCategory(@Body() dto: { name: string; code: string }) {
    return this.publicService.createSchoolCategory(dto);
  }

  @Get('schools/categories/:id')
  async getSchoolCategory(@Param('id') id: string) {
    return this.publicService.getSchoolCategory(id);
  }

  @Put('schools/categories/:id')
  async updateSchoolCategory(
    @Param('id') id: string,
    @Body() dto: { name?: string; code?: string }
  ) {
    return this.publicService.updateSchoolCategory(id, dto);
  }

  @Delete('schools/categories/:id')
  async deleteSchoolCategory(@Param('id') id: string) {
    return this.publicService.deleteSchoolCategory(id);
  }


  // ============================================
  // SECTION 3: SCHOOL SUB-ROUTES (specific patterns)
  // ============================================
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

  // ============================================
  // SECTION 4: SCHOOL PARAMETERIZED ROUTES (least specific)
  // These come LAST - catch-all for /schools/*
  // ============================================
  @Get('schools/:id')
  async getSchool(@Param('id') id: string) {
    return this.publicService.getSchool(id);
  }


  // ============================================
  // SECTION 5: CHECK ROUTES
  // ============================================
  @Post('run')
  run(@Req() req: AuthenticatedRequest, @Body() dto: RunCrosscheckDto): Promise<EligibilityResponse> {
    const userId = this.getUserId(req);
    return this.publicService.checkEligibility({
      profileId: dto.profileId,
      courseId: dto.courseId,
      schoolId: dto.schoolId,
      admissionYearId: dto.admissionYearId,
      userId,
    });
  }

  @Post('run-with-details')
  async runCheckWithDetails(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CheckEligibilityDto,
  ) {
    const authenticatedUserId = this.getUserId(req);

    // Determine if checking for self or someone else
    let profileOwnerId: string | undefined;
    let isTemporary = false;

    if (dto.checkForSelf && dto.userId) {
      profileOwnerId = dto.userId;
    } else if (dto.fullName) {
      isTemporary = dto.isTemporary || false;
    }

    // Find or create profile
    const profile = await this.publicService.findOrCreateProfile({
      createdByUserId: authenticatedUserId,
      profileOwnerId,
      fullName: dto.fullName,
      jambScore: dto.jambScore,
      jambYear: dto.jambYear,
      sittings: dto.sittings,
      olevelResults: dto.olevelResults,
      jambSubjects: dto.jambSubjects,
      isTemporary,
    });

    // Run eligibility check
    const result = await this.publicService.checkEligibility({
      profileId: profile.id,
      courseId: dto.courseId,
      schoolId: dto.schoolId,
      admissionYearId: dto.admissionYearId,
      userId: authenticatedUserId,
    });

    return {
      ...result,
      profile: {
        id: profile.id,
        fullName: profile.fullName,
        isOwnProfile: profile.userId === authenticatedUserId,
        isTemporary: profile.isTemporary || false,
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

}