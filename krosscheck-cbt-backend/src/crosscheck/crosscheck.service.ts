// crosscheck.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RunCrosscheckDto } from './dto/run-crosscheck.dto';
import { EligibilityResult } from './types/eligibility-result.type';
import { validateOlevel } from './validators/olevel.validator';
import { validateJambSubjects } from './validators/jamb.validator';

@Injectable()
export class CrosscheckService {
  constructor(private prisma: PrismaService) {}

  async run(
    userId: string,
    dto: RunCrosscheckDto,
  ): Promise<EligibilityResult> {
    const reasons: string[] = [];
    const reasonTypes: string[] = []; // Track reason types

    /* ---------------- LOAD USER DATA ---------------- */
    const profile = await this.prisma.academicProfile.findUnique({
      where: { id: dto.profileId },
      include: {
        olevelResults: true,
        jambSubjects: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Academic profile not found');
    }

    const jambScore = profile.jambScore ?? 0;

    /* ---------------- LOAD COURSE DATA ---------------- */
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const olevelReqs = await this.prisma.courseOlevelRequirement.findMany({
      where: { courseId: dto.courseId },
    });

    const jambReqs = await this.prisma.courseJambSubject.findMany({
      where: { courseId: dto.courseId },
    });

    /* ---------------- SCHOOL DATA (OPTIONAL) ---------------- */
    let generalCutoff: number | null = null;
    let schoolCutoff: number | null = null;
    let hasSchoolOverrides = false;
    
    // Store overrides separately instead of reassigning
    let schoolOverrides: any[] = [];

    if (dto.schoolId) {
      const school = await this.prisma.school.findUnique({
        where: { id: dto.schoolId },
      });

      if (!school) {
        throw new NotFoundException('School not found');
      }

      schoolOverrides = await this.prisma.schoolCourseSubjectOverride.findMany({
        where: {
          schoolId: dto.schoolId,
          courseId: dto.courseId,
        },
      });

      hasSchoolOverrides = schoolOverrides.length > 0;

      const jambGeneral = await this.prisma.jambGeneralCutoff.findFirst({
        where: {
          admissionYearId: dto.admissionYearId,
          schoolCategoryId: school.categoryId,
        },
      });

      generalCutoff = jambGeneral?.minScore ?? null;

      const scCutoff = await this.prisma.schoolCourseCutoff.findFirst({
        where: {
          admissionYearId: dto.admissionYearId,
          schoolId: dto.schoolId,
          courseId: dto.courseId,
        },
      });

      schoolCutoff = scCutoff?.cutoffScore ?? null;
    }

    const courseBenchmark = await this.prisma.courseCutoff.findFirst({
      where: { courseId: dto.courseId },
    });

    /* ---------------- STEP 1: OLEVEL ---------------- */
    const olevelOk = validateOlevel(
      profile.olevelResults,
      olevelReqs,
      reasons,
    );

    if (!olevelOk) {
      reasonTypes.push('olevel'); // Track reason type
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        null,
        reasons,
        reasonTypes,
      );
    }

    /* ---------------- STEP 2: JAMB SUBJECTS ---------------- */
    let jambOk: boolean;
    
    if (hasSchoolOverrides) {
      // Create a custom validator for school overrides or adapt existing one
      jambOk = this.validateJambWithOverrides(
        profile.jambSubjects,
        schoolOverrides,
        reasons,
      );
    } else {
      jambOk = validateJambSubjects(
        profile.jambSubjects,
        jambReqs,
        reasons,
      );
    }

    if (!jambOk) {
      reasonTypes.push('jamb'); // Track reason type
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        null,
        reasons,
        reasonTypes,
      );
    }

    /* ---------------- STEP 3: GENERAL CUTOFF ---------------- */
    if (generalCutoff !== null && jambScore < generalCutoff) {
      reasons.push(`Below JAMB general cutoff for institution (${jambScore} < ${generalCutoff})`);
      reasonTypes.push('cutoff'); // Track reason type
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        generalCutoff,
        reasons,
        reasonTypes,
      );
    }

    /* ---------------- STEP 4: FINAL CUTOFF ---------------- */
    const finalCutoff =
      schoolCutoff ??
      courseBenchmark?.recommendedScore ??
      generalCutoff;

    /* ---------------- STEP 5: FINAL DECISION ---------------- */
    let status: EligibilityResult['status'];

    if (finalCutoff === null) {
      status = 'not_eligible'; // Change from 'no_cutoff_data' to valid status
      reasons.push('No cutoff information available for this selection');
      reasonTypes.push('cutoff'); // Track reason type
    } else if (jambScore >= finalCutoff) {
      status = 'eligible';
    } else if (jambScore >= finalCutoff - 10) {
      status = 'partial';
      reasons.push(`Score slightly below cutoff (${jambScore} < ${finalCutoff})`);
      reasonTypes.push('cutoff'); // Track reason type
    } else {
      status = 'not_eligible';
      reasons.push(`Score below cutoff (${jambScore} < ${finalCutoff})`);
      reasonTypes.push('cutoff'); // Track reason type
    }

    return this.saveAndReturn(
      userId,
      dto,
      status,
      finalCutoff,
      reasons,
      reasonTypes,
    );
  }

  /* ---------------- CUSTOM VALIDATOR FOR SCHOOL OVERRIDES ---------------- */
  private validateJambWithOverrides(
    studentSubjects: any[],
    overrides: any[],
    reasons: string[],
  ): boolean {
    const fails: string[] = [];
    
    for (const override of overrides) {
      const studentHasSubject = studentSubjects.some(
        (s) => s.subjectId === override.subjectId
      );
      
      if (override.ruleType === 'required' && !studentHasSubject) {
        fails.push(`Required by school: ${override.subjectId}`);
      }
      
      if (override.ruleType === 'forbidden' && studentHasSubject) {
        fails.push(`Forbidden by school: ${override.subjectId}`);
      }
    }
    
    if (fails.length > 0) {
      reasons.push(...fails);
      return false;
    }
    
    return true;
  }

  /* ---------------- SAVE HISTORY ---------------- */
  private async saveAndReturn(
    userId: string,
    dto: RunCrosscheckDto,
    status: 'eligible' | 'partial' | 'not_eligible', // Fixed: removed 'no_cutoff_data'
    finalCutoff: number | null,
    reasons: string[],
    reasonTypes: string[] = [], // Added reasonTypes parameter
  ): Promise<EligibilityResult> {
    // Prepare fail reasons with both message and reasonType
    const failReasonsData = reasons.map((message, index) => ({
      message,
      reasonType: reasonTypes[index] || 'general', // Default to 'general' if no type
    }));

    const record = await this.prisma.crosscheckRequest.create({
      data: {
        userId: userId,
        profileId: dto.profileId,
        courseId: dto.courseId,
        schoolId: dto.schoolId,
        admissionYearId: dto.admissionYearId,
        finalCutoff,
        eligibilityStatus: status,
        failReasons: {
          create: failReasonsData,
        },
      },
    });

    return {
      status,
      finalCutoff,
      reasons,
    };
  }
}