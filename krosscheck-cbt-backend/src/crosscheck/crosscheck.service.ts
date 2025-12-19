// crosscheck.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RunCrosscheckDto } from './dto/run-crosscheck.dto';
import { EligibilityResult } from './types/eligibility-result.type';
import { validateOlevel } from './validators/olevel.validator';
import { validateJambSubjects } from './validators/jamb.validator';

@Injectable()
export class CrosscheckService {
  constructor(private prisma: PrismaService) {}

  async run(
    userId: number,
    dto: RunCrosscheckDto,
  ): Promise<EligibilityResult> {
    const reasons: string[] = [];

    /* ---------------- LOAD USER DATA ---------------- */
    const profile = await this.prisma.userAcademicProfile.findUnique({
      where: { id: dto.profileId },
      include: {
        olevelResults: true,
        jambSubjects: true,
      },
    });

    const jambScore = profile.jambScore;

    /* ---------------- LOAD COURSE DATA ---------------- */
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    const olevelReqs = await this.prisma.courseOlevelRequirement.findMany({
      where: { courseId: dto.courseId },
    });

    const jambReqs = await this.prisma.courseJambSubject.findMany({
      where: { courseId: dto.courseId },
    });

    /* ---------------- SCHOOL DATA (OPTIONAL) ---------------- */
    let generalCutoff = null;
    let schoolCutoff = null;
    let effectiveJambReqs = jambReqs;

    if (dto.schoolId) {
      const school = await this.prisma.school.findUnique({
        where: { id: dto.schoolId },
      });

      const overrides = await this.prisma.schoolCourseSubjectOverride.findMany({
        where: {
          schoolId: dto.schoolId,
          courseId: dto.courseId,
        },
      });

      if (overrides.length > 0) {
        effectiveJambReqs = overrides;
      }

      const jambGeneral = await this.prisma.jambGeneralCutoff.findFirst({
        where: {
          yearId: dto.yearId,
          schoolCategoryId: school.categoryId,
        },
      });

      generalCutoff = jambGeneral?.minScore ?? null;

      const scCutoff = await this.prisma.schoolCourseCutoff.findFirst({
        where: {
          yearId: dto.yearId,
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
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        null,
        reasons,
      );
    }

    /* ---------------- STEP 2: JAMB SUBJECTS ---------------- */
    const jambOk = validateJambSubjects(
      profile.jambSubjects,
      effectiveJambReqs,
      reasons,
    );

    if (!jambOk) {
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        null,
        reasons,
      );
    }

    /* ---------------- STEP 3: GENERAL CUTOFF ---------------- */
    if (generalCutoff !== null && jambScore < generalCutoff) {
      reasons.push('Below JAMB general cutoff for institution');
      return this.saveAndReturn(
        userId,
        dto,
        'not_eligible',
        generalCutoff,
        reasons,
      );
    }

    /* ---------------- STEP 4: FINAL CUTOFF ---------------- */
    const finalCutoff =
      schoolCutoff ??
      courseBenchmark?.recommendedScore ??
      generalCutoff;

    /* ---------------- STEP 5: FINAL DECISION ---------------- */
    let status: EligibilityResult['status'];

    if (jambScore >= finalCutoff) {
      status = 'eligible';
    } else if (jambScore >= finalCutoff - 10) {
      status = 'partial';
      reasons.push('Score slightly below cutoff');
    } else {
      status = 'not_eligible';
      reasons.push('Score below cutoff');
    }

    return this.saveAndReturn(
      userId,
      dto,
      status,
      finalCutoff,
      reasons,
    );
  }

  /* ---------------- SAVE HISTORY ---------------- */
  private async saveAndReturn(
    userId: number,
    dto: RunCrosscheckDto,
    status: EligibilityResult['status'],
    finalCutoff: number | null,
    reasons: string[],
  ): Promise<EligibilityResult> {
    const record = await this.prisma.crosscheckRequest.create({
      data: {
        userId,
        profileId: dto.profileId,
        courseId: dto.courseId,
        schoolId: dto.schoolId,
        yearId: dto.yearId,
        finalCutoff,
        eligibilityStatus: status,
        failReasons: {
          create: reasons.map((r) => ({ message: r })),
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
