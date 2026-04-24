// /src/crosscheck/services/public.service.ts
// /src/crosscheck/public/public.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CheckEligibilityDto } from '../dto/check-eligibility.dto';
import {
  EligibilityStatus,
  EligibilityResults,
  EligibilityResponse,
  OlevelCheckResult,
  JambCheckResult,
  CutoffCheckResult,
  FailReason,
} from '../types/eligibility.types'; // ← import from shared file
import {
  AcademicProfile,
  CrosscheckCourse,
  School,
  AdmissionYear,
  OlevelResult,
  CourseOlevelRequirement,
  JambSubject as UserJambSubject,
  CourseJambSubject,
  SchoolCourseSubjectOverride,
} from '@prisma/client';
import { JambOlevelConsistencyDto } from '../dto/jamb-olevel-consistency.dto';
import { ScoreBasedSearchDto } from '../dto/score-based-search.dto';
import { JambOnlyCheckDto } from '../dto/jamb-only-check.dto';
import { OlevelOnlyCheckDto } from '../dto/olevel-only-check.dto';

// Keep these local — they're just internal DB shape helpers
type SubjectType = {
  id: string;
  name: string;
  isGlobalCompulsory: boolean;
  code?: string | null;
  status: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type ProfileWithRelations = AcademicProfile & {
  olevelResults: (OlevelResult & { subject: SubjectType })[];
  jambSubjects: (UserJambSubject & { subject: SubjectType })[];
};

type CourseWithRelations = CrosscheckCourse & {
  olevelRequirements: (CourseOlevelRequirement & { subject: SubjectType })[];
  jambSubjects: (CourseJambSubject & { subject: SubjectType })[];
  cutoffs: {
    id: string;
    courseId: string;
    recommendedScore: number;
    createdAt: Date;
    updatedAt: Date;
  }[];
};

type SchoolWithCategory = School & {
  category: {
    id: string;
    name: string;
    code: string;
    createdAt: Date;
    updatedAt: Date;
  };
};

@Injectable()
export class PublicService {
  constructor(private prisma: PrismaService) { }

  async checkEligibility(dto: CheckEligibilityDto): Promise<EligibilityResponse> {
    const { profileId, courseId, schoolId, admissionYearId } = dto;

    const [profile, course, admissionYear] = await Promise.all([
      this.prisma.academicProfile.findUnique({
        where: { id: profileId },
        include: {
          olevelResults: { include: { subject: true } },
          jambSubjects: { include: { subject: true } },
        },
      }) as Promise<ProfileWithRelations | null>,
      this.prisma.crosscheckCourse.findUnique({
        where: { id: courseId },
        include: {
          olevelRequirements: { include: { subject: true } },
          jambSubjects: { include: { subject: true } },
          cutoffs: true,
        },
      }) as Promise<CourseWithRelations | null>,
      this.prisma.admissionYear.findUnique({ where: { id: admissionYearId } }),
    ]);

    if (!profile) throw new NotFoundException('Academic profile not found');
    if (!course) throw new NotFoundException('Course not found');
    if (!admissionYear) throw new NotFoundException('Admission year not found');

    let school: SchoolWithCategory | null = null;
    if (schoolId) {
      school = await this.prisma.school.findUnique({
        where: { id: schoolId },
        include: { category: true },
      }) as SchoolWithCategory | null;
      if (!school) throw new NotFoundException('School not found');
    }

    // Fetch school overrides if school provided
    const schoolOverrides: SchoolCourseSubjectOverride[] = schoolId
      ? await this.prisma.schoolCourseSubjectOverride.findMany({
        where: { schoolId, courseId },
      })
      : [];

    const results = await this.performChecks(
      profile,
      course,
      school,
      admissionYear,
      schoolOverrides,
    );

    const crosscheckRequest = await this.prisma.crosscheckRequest.create({
      data: {
        userId: profile.createdByUserId,
        profileId: profile.id,
        courseId: course.id,
        schoolId: school?.id,
        admissionYearId: admissionYear.id,
        finalCutoff: results.finalCutoff,
        eligibilityStatus: results.isEligible ? 'eligible' : 'not_eligible',
        failReasons: {
          create: results.failReasons.map((reason) => ({
            reasonType: reason.type,
            message: reason.message,
            details: reason.details,
          })),
        },
      },
      include: { failReasons: true },
    });

    return {
      ...crosscheckRequest,
      eligibilityStatus: crosscheckRequest.eligibilityStatus as EligibilityStatus,
      checks: results,
    };
  }

  private async performChecks(
    profile: ProfileWithRelations,
    course: CourseWithRelations,
    school: SchoolWithCategory | null,
    admissionYear: AdmissionYear,
    schoolOverrides: SchoolCourseSubjectOverride[],
  ): Promise<EligibilityResults> {
    const failReasons: FailReason[] = [];
    let isEligible = true;

    const olevelResult = this.checkOlevelRequirements(
      profile.olevelResults,
      course.olevelRequirements,
    );
    if (!olevelResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'olevel',
        message: olevelResult.message,
        details: olevelResult.details,
      });
    }

    const jambResult = this.checkJambSubjects(
      profile.jambSubjects,
      course.jambSubjects,
      schoolOverrides,
    );
    if (!jambResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'jamb',
        message: jambResult.message,
        details: jambResult.details,
      });
    }

    const cutoffResult = await this.checkCutoff(
      profile.jambScore || 0,
      course,
      school,
      admissionYear,
    );
    if (!cutoffResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'cutoff',
        message: cutoffResult.message,
        details: cutoffResult.details,
      });
    }

    return {
      isEligible,
      finalCutoff: cutoffResult.cutoff,
      failReasons,
      olevel: olevelResult,
      jamb: jambResult,
      cutoff: cutoffResult,
    };
  }


  private checkOlevelRequirements(
    studentResults: (OlevelResult & { subject: { id: string; name: string } })[],
    courseRequirements: (CourseOlevelRequirement & { subject: { id: string; name: string } })[]
  ): OlevelCheckResult {
    const fails: string[] = [];
    const warnings: string[] = [];

    // Group requirements by group
    const groupedRequirements = courseRequirements.reduce((acc: Record<string, typeof courseRequirements>, req) => {
      const groupKey = req.groupKey || 'individual';
      if (!acc[groupKey]) acc[groupKey] = [];
      acc[groupKey].push(req);
      return acc;
    }, {});

    // Check each group
    for (const [groupKey, requirements] of Object.entries(groupedRequirements)) {
      if (groupKey === 'individual') {
        // Check individual requirements
        for (const req of requirements) {
          const studentResult = studentResults.find(r => r.subjectId === req.subjectId);

          if (!studentResult) {
            if (req.isCompulsory) {
              fails.push(`Missing compulsory subject: ${req.subject.name}`);
            }
          } else if (studentResult.grade > req.minGrade) {
            // Grade is worse than required (higher number = worse grade)
            const message = `${req.subject.name}: Grade ${this.gradeNumberToText(studentResult.grade)} is worse than required ${this.gradeNumberToText(req.minGrade)}`;
            if (req.isCompulsory) {
              fails.push(message);
            } else {
              warnings.push(message);
            }
          }
        }
      } else {
        // Check group requirements (e.g., ANY_2_SCIENCE)
        const groupResults = requirements.filter(req => {
          const studentResult = studentResults.find(r => r.subjectId === req.subjectId);
          return studentResult && studentResult.grade <= req.minGrade;
        });

        // Parse group requirement (e.g., "ANY_2_SCIENCE" -> min 2)
        const match = groupKey.match(/ANY_(\d+)/);
        const requiredCount = match ? parseInt(match[1]) : 1;

        if (groupResults.length < requiredCount) {
          const subjectNames = requirements.map(r => r.subject.name).join(', ');
          fails.push(`Need ${requiredCount} from: ${subjectNames} (got ${groupResults.length})`);
        }
      }
    }

    const passed = fails.length === 0;
    return {
      passed,
      message: passed ? 'O\'Level requirements met' : 'Failed O\'Level requirements',
      details: {
        fails,
        warnings,
        totalRequirements: courseRequirements.length,
        metRequirements: courseRequirements.length - fails.length,
      },
    };
  }

  // Update the checkJambSubjects method
  private checkJambSubjects(
    studentSubjects: (UserJambSubject & { subject: SubjectType })[],
    courseSubjects: (CourseJambSubject & { subject: SubjectType })[],
    schoolOverrides?: SchoolCourseSubjectOverride[]
  ): JambCheckResult {
    const fails: string[] = [];

    // If school has overrides, apply them on top of course requirements
    if (schoolOverrides && schoolOverrides.length > 0) {
      for (const override of schoolOverrides) {
        const studentHasSubject = studentSubjects.some(
          s => s.subjectId === override.subjectId
        );

        if (override.ruleType === 'required' && !studentHasSubject) {
          fails.push(`Required by school: subject not in your JAMB combination`);
        }
        if (override.ruleType === 'forbidden' && studentHasSubject) {
          fails.push(`Forbidden by school: remove this subject from your combination`);
        }
      }
    }

    // Check English (must be present and compulsory)
    const englishSubject = courseSubjects.find(s => s.subject.isGlobalCompulsory);
    if (englishSubject) {
      const hasEnglish = studentSubjects.some(s => s.subjectId === englishSubject.subjectId);
      if (!hasEnglish) {
        fails.push('Missing English subject in JAMB');
      }
    }

    // Check other compulsory subjects
    const otherCompulsory = courseSubjects.filter(s => s.isCompulsory && !s.subject.isGlobalCompulsory);
    for (const subject of otherCompulsory) {
      const hasSubject = studentSubjects.some(s => s.subjectId === subject.subjectId);
      if (!hasSubject) {
        fails.push(`Missing compulsory subject: ${subject.subject.name}`);
      }
    }

    // Check group requirements
    const groupedSubjects = courseSubjects.reduce((acc: Record<string, typeof courseSubjects>, sub) => {
      const groupKey = sub.groupKey || 'individual';
      if (!acc[groupKey]) acc[groupKey] = [];
      acc[groupKey].push(sub);
      return acc;
    }, {});

    for (const [groupKey, subjects] of Object.entries(groupedSubjects)) {
      if (groupKey !== 'individual') {
        const match = groupKey.match(/ANY_(\d+)/);
        const requiredCount = match ? parseInt(match[1]) : 1;

        const matchingSubjects = subjects.filter(sub =>
          studentSubjects.some(s => s.subjectId === sub.subjectId)
        );

        if (matchingSubjects.length < requiredCount) {
          const subjectNames = subjects.map(s => s.subject.name).join(', ');
          fails.push(`Need ${requiredCount} from: ${subjectNames}`);
        }
      }
    }

    const passed = fails.length === 0;
    return {
      passed,
      message: passed ? 'JAMB subjects requirements met' : 'Failed JAMB subjects requirements',
      details: {
        fails,
        totalRequired: courseSubjects.length,
        metCount: courseSubjects.length - fails.length,
      },
    };
  }


  private async checkCutoff(
    jambScore: number,
    course: CourseWithRelations,
    school: SchoolWithCategory | null,
    admissionYear: AdmissionYear
  ): Promise<CutoffCheckResult> {
    let cutoff: number | null = null;
    let message = '';
    let passed = false;

    // Priority order for cutoff:
    // 1. School-specific cutoff for the year
    // 2. Course benchmark cutoff
    // 3. JAMB general cutoff for school category

    if (school) {
      // Check school-specific cutoff
      const schoolCutoff = await this.prisma.schoolCourseCutoff.findFirst({
        where: {
          schoolId: school.id,
          courseId: course.id,
          admissionYearId: admissionYear.id,
        },
      });

      if (schoolCutoff) {
        cutoff = schoolCutoff.cutoffScore;
        passed = jambScore >= cutoff;
        message = passed
          ? `Meets school cutoff (${cutoff})`
          : `Below school cutoff: ${jambScore} < ${cutoff}`;
      }
    }

    if (!cutoff && course.cutoffs?.[0]) {
      // Check course benchmark cutoff
      cutoff = course.cutoffs[0].recommendedScore;
      passed = jambScore >= cutoff;
      message = passed
        ? `Meets course benchmark cutoff (${cutoff})`
        : `Below course benchmark: ${jambScore} < ${cutoff}`;
    }

    if (!cutoff && school) {
      // Check JAMB general cutoff for school category
      const generalCutoff = await this.prisma.jambGeneralCutoff.findFirst({
        where: {
          admissionYearId: admissionYear.id,
          schoolCategoryId: school.categoryId,
        },
      });

      if (generalCutoff) {
        cutoff = generalCutoff.minScore;
        passed = jambScore >= cutoff;
        message = passed
          ? `Meets JAMB general cutoff for ${school.category.name} (${cutoff})`
          : `Below JAMB general cutoff: ${jambScore} < ${cutoff}`;
      }
    }

    if (!cutoff) {
      // No cutoff found
      passed = false;
      message = 'No cutoff information available';
    }

    return {
      passed,
      cutoff,
      message,
      details: {
        jambScore,
        requiredCutoff: cutoff,
        difference: cutoff ? jambScore - cutoff : null,
      },
    };
  }



  // /src/crosscheck/public/public.service.ts
  async getUserHistory(userId: string, query: { search?: string; page?: number; limit?: number }) {
    const { search, page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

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
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.crosscheckRequest.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getCrosscheckResult(id: string) { // Changed from number to string
    const result = await this.prisma.crosscheckRequest.findUnique({
      where: { id },
      include: {
        course: true,
        school: true,
        year: true,
        failReasons: true,
      },
    });

    if (!result) {
      throw new NotFoundException('Crosscheck result not found');
    }

    return result;
  }

  // /src/crosscheck/public/public.service.ts
  // Add these methods to your existing PublicService class

  // 1. JAMB Only Check - Find courses that match JAMB subject combination
  async checkJambOnly(dto: JambOnlyCheckDto) {
    const { jambSubjects, jambScore, schoolId, admissionYearId } = dto;

    // Get all active courses
    const courses = await this.prisma.crosscheckCourse.findMany({
      where: { status: true },
      include: {
        jambSubjects: { include: { subject: true } },
        cutoffs: true,
      },
    });

    const results: {
      course: { id: string; name: string; category: string };
      jambMatch: { matched: boolean; matchedSubjects: string[]; missingSubjects: string[]; extraSubjects: string[] };
      cutoff: { passed: boolean; required: number | null; hasScore: boolean };
      eligible: boolean;
    }[] = [];

    for (const course of courses) {
      // Check if JAMB subjects match course requirements
      const jambMatch = this.checkJambSubjectMatch(
        jambSubjects.map(s => ({ subjectId: s.subjectId })),
        course.jambSubjects
      );

      if (!jambMatch.matched) continue;

      // Check cutoff if score provided
      let cutoffPassed = true;
      let requiredCutoff: number | null = null;

      if (jambScore) {
        // Get appropriate cutoff
        if (schoolId) {
          const schoolCutoff = await this.prisma.schoolCourseCutoff.findFirst({
            where: { schoolId, courseId: course.id, admissionYearId },
          });
          if (schoolCutoff) {
            requiredCutoff = schoolCutoff.cutoffScore;
            cutoffPassed = requiredCutoff !== null ? jambScore >= requiredCutoff : true;
          }
        }

        // If no school cutoff, check course benchmark
        if (requiredCutoff === null && course.cutoffs?.[0]) {
          requiredCutoff = course.cutoffs[0].recommendedScore;
          cutoffPassed = requiredCutoff !== null ? jambScore >= requiredCutoff : true;
        }
      }

      results.push({
        course: {
          id: course.id,
          name: course.name,
          category: course.category,
        },
        jambMatch: {
          matched: jambMatch.matched,
          matchedSubjects: jambMatch.matchedSubjects,
          missingSubjects: jambMatch.missingSubjects,
          extraSubjects: jambMatch.extraSubjects,
        },
        cutoff: {
          passed: cutoffPassed,
          required: requiredCutoff,
          hasScore: !!jambScore,
        },
        eligible: jambMatch.matched && cutoffPassed,
      });
    }

    // Sort by eligibility
    results.sort((a, b) => (b.eligible ? 1 : 0) - (a.eligible ? 1 : 0));

    return results;
  }

  // 2. O'Level Only Check - Find courses where O'Level meets requirements
  async checkOlevelOnly(dto: OlevelOnlyCheckDto) {
    const { olevelResults, sittings = 1 } = dto;

    // Get all active courses
    const courses = await this.prisma.crosscheckCourse.findMany({
      where: { status: true },
      include: {
        olevelRequirements: { include: { subject: true } },
      },
    });

    const results: {
      course: { id: string; name: string; category: string };
      olevelCheck: {
        passed: boolean;
        fails: string[];
        warnings: string[];
        metRequirements: number;
        totalRequirements: number;
      };
      eligible: boolean;
    }[] = [];

    for (const course of courses) {
      // Check O'Level requirements
      const olevelCheck = this.checkOlevelRequirementsWithSittings(
        olevelResults,
        course.olevelRequirements,
        sittings
      );

      results.push({
        course: {
          id: course.id,
          name: course.name,
          category: course.category,
        },
        olevelCheck: {
          passed: olevelCheck.passed,
          fails: olevelCheck.details.fails,
          warnings: olevelCheck.details.warnings,
          metRequirements: olevelCheck.details.metRequirements,
          totalRequirements: olevelCheck.details.totalRequirements,
        },
        eligible: olevelCheck.passed,
      });
    }

    results.sort((a, b) => (b.eligible ? 1 : 0) - (a.eligible ? 1 : 0));

    return results;
  }

  // Helper: Check O'Level with multiple sittings
  private checkOlevelRequirementsWithSittings(
    studentResults: { subjectId: string; grade: number; sitting?: number }[],
    courseRequirements: any[],
    maxSittings: number
  ): OlevelCheckResult {
    // Group results by sitting
    const resultsBySitting = new Map<number, typeof studentResults>();
    for (const result of studentResults) {
      const sitting = result.sitting || 1;
      if (!resultsBySitting.has(sitting)) {
        resultsBySitting.set(sitting, []);
      }
      resultsBySitting.get(sitting)!.push(result);
    }

    // Combine results from allowed sittings (best grade per subject)
    const bestResults = new Map<string, { subjectId: string; grade: number; sitting: number }>();
    for (let sitting = 1; sitting <= maxSittings; sitting++) {
      const results = resultsBySitting.get(sitting) || [];
      for (const result of results) {
        const existing = bestResults.get(result.subjectId);
        if (!existing || result.grade < existing.grade) {
          bestResults.set(result.subjectId, { ...result, sitting });
        }
      }
    }

    const combinedResults = Array.from(bestResults.values());

    // Use the new simple checker instead
    return this.checkOlevelRequirementsSimple(combinedResults, courseRequirements);
  }

  // 3. Score-Based Course Finder
  async findCoursesByScore(dto: ScoreBasedSearchDto) {
    const { jambScore, schoolId, admissionYearId } = dto;

    const results: {
      course: any;
      cutoffSource: string;
      cutoffScore: number;
      schoolSpecific: boolean;
      schoolName?: string;
    }[] = [];

    if (schoolId) {
      // Get school-specific cutoffs
      const schoolCutoffs = await this.prisma.schoolCourseCutoff.findMany({
        where: { schoolId, admissionYearId, cutoffScore: { lte: jambScore } },
        include: {
          course: true,
          school: true,
        },
      });

      for (const sc of schoolCutoffs) {
        results.push({
          course: sc.course,
          cutoffSource: 'school',
          cutoffScore: sc.cutoffScore,
          schoolSpecific: true,
          schoolName: sc.school?.name,
        });
      }

      return this.groupResultsBySchool(results);
    } else {
      // Get all courses where cutoff <= jambScore
      const courseCutoffs = await this.prisma.courseCutoff.findMany({
        where: { recommendedScore: { lte: jambScore } },
        include: { course: true },
      });

      for (const cc of courseCutoffs) {
        results.push({
          course: cc.course,
          cutoffSource: 'course',
          cutoffScore: cc.recommendedScore,
          schoolSpecific: false,
        });
      }

      return this.groupResultsByCategory(results);
    }
  }

  // 4. JAMB + O'Level Consistency Check
  async checkJambOlevelConsistency(dto: JambOlevelConsistencyDto) {
    const { jambSubjects, olevelResults } = dto;

    const inconsistencies: {
      subjectId: string;
      issue: string;
      severity: string;
    }[] = [];

    const validSubjects: {
      subjectId: string;
      grade: number;
      gradeText: string;
    }[] = [];

    for (const jambSub of jambSubjects) {
      const olevelMatch = olevelResults.find(
        o => o.subjectId === jambSub.subjectId && o.grade <= 6 // Credit (C6 or better)
      );

      if (!olevelMatch) {
        inconsistencies.push({
          subjectId: jambSub.subjectId,
          issue: 'Not found in O\'Level results or grade below credit',
          severity: 'error',
        });
      } else if (olevelMatch.grade > 6) {
        inconsistencies.push({
          subjectId: jambSub.subjectId,
          issue: `Grade ${this.gradeNumberToText(olevelMatch.grade)} is below credit requirement`,
          severity: 'error',
        });
      } else {
        validSubjects.push({
          subjectId: jambSub.subjectId,
          grade: olevelMatch.grade,
          gradeText: this.gradeNumberToText(olevelMatch.grade),
        });
      }
    }

    return {
      isValid: inconsistencies.length === 0,
      validSubjects,
      inconsistencies,
      summary: {
        totalJambSubjects: jambSubjects.length,
        validCount: validSubjects.length,
        invalidCount: inconsistencies.length,
      },
    };
  }

  // Helper: Check JAMB subject match
  private checkJambSubjectMatch(
    studentSubjects: { subjectId: string }[],
    courseSubjects: any[]
  ): {
    matched: boolean;
    matchedSubjects: string[];
    missingSubjects: string[];
    extraSubjects: string[];
  } {
    const studentSubjectIds = new Set(studentSubjects.map(s => s.subjectId));
    const courseRequiredIds = new Set(
      courseSubjects.filter(cs => cs.isCompulsory).map(cs => cs.subjectId)
    );
    const courseOptionalIds = new Set(
      courseSubjects.filter(cs => !cs.isCompulsory).map(cs => cs.subjectId)
    );

    const missingSubjects: string[] = [];
    const matchedSubjects: string[] = [];
    const extraSubjects: string[] = [];

    // Check required subjects
    for (const reqId of courseRequiredIds) {
      if (studentSubjectIds.has(reqId)) {
        matchedSubjects.push(reqId);
      } else {
        missingSubjects.push(reqId);
      }
    }

    // Check optional subjects
    for (const optId of courseOptionalIds) {
      if (studentSubjectIds.has(optId)) {
        matchedSubjects.push(optId);
      }
    }

    // Check for extra subjects not in requirements
    for (const studentId of studentSubjectIds) {
      if (!courseRequiredIds.has(studentId) && !courseOptionalIds.has(studentId)) {
        extraSubjects.push(studentId);
      }
    }

    return {
      matched: missingSubjects.length === 0,
      matchedSubjects,
      missingSubjects,
      extraSubjects,
    };
  }

  // Helper: Group results by school
  private groupResultsBySchool(results: any[]): any[] {
    const grouped = new Map<string, { schoolName: string; courses: any[] }>();

    for (const result of results) {
      const key = result.schoolSpecific ? result.schoolName : 'all_schools';
      if (!grouped.has(key)) {
        grouped.set(key, {
          schoolName: result.schoolSpecific ? result.schoolName : 'All Schools',
          courses: [],
        });
      }
      grouped.get(key)!.courses.push(result.course);
    }

    return Array.from(grouped.values());
  }

  // Helper: Group results by category
  private groupResultsByCategory(results: any[]): any[] {
    const grouped = new Map<string, { category: string; courses: any[] }>();

    for (const result of results) {
      const category = result.course.category;
      if (!grouped.has(category)) {
        grouped.set(category, {
          category,
          courses: [],
        });
      }
      grouped.get(category)!.courses.push(result.course);
    }

    return Array.from(grouped.values());
  }


  // private gradeNumberToText(grade: number): string {
  //   const grades = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6'];
  //   return grades[grade - 1] || `Unknown (${grade})`;
  // }

  // Helper: Convert grade number to text (already exists, but ensure it's there)
  private gradeNumberToText(grade: number): string {
    const grades: Record<number, string> = {
      1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6',
      7: 'D7', 8: 'E8', 9: 'F9'
    };
    return grades[grade] || `Grade ${grade}`;
  }


  // Add this new helper method to check O'Level with simplified results
  // Add this to your PublicService class
  private checkOlevelRequirementsSimple(
    studentResults: { subjectId: string; grade: number; sitting?: number }[],
    courseRequirements: any[]
  ): OlevelCheckResult {
    const fails: string[] = [];
    const warnings: string[] = [];

    // Group requirements by group
    const groupedRequirements: Record<string, any[]> = {};
    for (const req of courseRequirements) {
      const groupKey = req.groupKey || 'individual';
      if (!groupedRequirements[groupKey]) {
        groupedRequirements[groupKey] = [];
      }
      groupedRequirements[groupKey].push(req);
    }

    // Check each group
    for (const groupKey in groupedRequirements) {
      const requirements = groupedRequirements[groupKey];

      if (groupKey === 'individual') {
        // Check individual requirements
        for (const req of requirements) {
          const studentResult = studentResults.find(r => r.subjectId === req.subjectId);

          if (!studentResult) {
            if (req.isCompulsory) {
              fails.push(`Missing compulsory subject: ${req.subject.name}`);
            }
          } else if (studentResult.grade > req.minGrade) {
            const message = `${req.subject.name}: Grade ${this.gradeNumberToText(studentResult.grade)} is worse than required ${this.gradeNumberToText(req.minGrade)}`;
            if (req.isCompulsory) {
              fails.push(message);
            } else {
              warnings.push(message);
            }
          }
        }
      } else {
        // Check group requirements
        const groupResults = requirements.filter((req: any) => {
          const studentResult = studentResults.find(r => r.subjectId === req.subjectId);
          return studentResult && studentResult.grade <= req.minGrade;
        });

        const match = groupKey.match(/ANY_(\d+)/);
        const requiredCount = match ? parseInt(match[1]) : 1;

        if (groupResults.length < requiredCount) {
          const subjectNames = requirements.map((r: any) => r.subject.name).join(', ');
          fails.push(`Need ${requiredCount} from: ${subjectNames} (got ${groupResults.length})`);
        }
      }
    }

    return {
      passed: fails.length === 0,
      message: fails.length === 0 ? 'O\'Level requirements met' : 'Failed O\'Level requirements',
      details: {
        fails,
        warnings,
        totalRequirements: courseRequirements.length,
        metRequirements: courseRequirements.length - fails.length,
      },
    };
  }


  // /src/crosscheck/public/public.service.ts

  // Add this method to get school cutoff marks
  async getSchoolCutoffs(
    schoolId: string,
    admissionYearId?: string,
    search?: string,
    minScore?: number,
    maxScore?: number
  ) {
    const where: any = { schoolId };

    if (admissionYearId) {
      where.admissionYearId = admissionYearId;
    }

    if (minScore !== undefined) {
      where.cutoffScore = { gte: minScore };
    }

    if (maxScore !== undefined) {
      where.cutoffScore = { ...where.cutoffScore, lte: maxScore };
    }

    const cutoffs = await this.prisma.schoolCourseCutoff.findMany({
      where,
      include: {
        course: true,
        year: true,
        school: true,
      },
      orderBy: { cutoffScore: 'desc' },
    });

    // Apply search filter (course name)
    let filteredCutoffs = cutoffs;
    if (search) {
      filteredCutoffs = cutoffs.filter(c =>
        c.course?.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Group by course category for better organization
    const groupedByCategory = filteredCutoffs.reduce((acc, cutoff) => {
      const category = cutoff.course?.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push({
        id: cutoff.id,
        courseId: cutoff.courseId,
        courseName: cutoff.course?.name,
        cutoffScore: cutoff.cutoffScore,
        admissionYear: cutoff.year?.year,
        admissionYearId: cutoff.admissionYearId,
        createdAt: cutoff.createdAt,
        updatedAt: cutoff.updatedAt,
      });
      return acc;
    }, {} as Record<string, any[]>);

    // Get school info
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      include: { category: true },
    });

    // Get available admission years for this school
    const availableYears = await this.prisma.schoolCourseCutoff.findMany({
      where: { schoolId },
      distinct: ['admissionYearId'],
      include: { year: true },
      orderBy: { year: { year: 'desc' } },
    });

    return {
      school: {
        id: school?.id,
        name: school?.name,
        category: school?.category?.name,
        ownership: school?.ownership,
      },
      summary: {
        totalCourses: filteredCutoffs.length,
        averageCutoff: filteredCutoffs.reduce((sum, c) => sum + c.cutoffScore, 0) / (filteredCutoffs.length || 1),
        highestCutoff: Math.max(...filteredCutoffs.map(c => c.cutoffScore), 0),
        lowestCutoff: Math.min(...filteredCutoffs.map(c => c.cutoffScore), Infinity),
      },
      cutoffs: groupedByCategory,
      availableYears: availableYears.map(ay => ({
        id: ay.admissionYearId,
        year: ay.year?.year,
        isActive: ay.year?.isActive,
      })),
      lastUpdated: new Date().toISOString(),
    };
  }

  // /src/crosscheck/public/public.service.ts

  async getSystemSummary() {
    try {
      // School counts
      const [totalSchools, activeSchools] = await Promise.all([
        this.prisma.school.count(),
        this.prisma.school.count({ where: { status: true } }),
      ]);

      // Course counts
      const [totalCourses, activeCourses] = await Promise.all([
        this.prisma.crosscheckCourse.count(),
        this.prisma.crosscheckCourse.count({ where: { status: true } }),
      ]);

      // Subject counts
      const [totalSubjects, activeSubjects] = await Promise.all([
        this.prisma.olevelSubject.count(),
        this.prisma.olevelSubject.count({ where: { status: true } }),
      ]);

      // Profile and check counts
      const [
        totalProfiles,
        totalChecks,
        eligibleChecks,
        partialChecks,
        notEligibleChecks,
      ] = await Promise.all([
        this.prisma.academicProfile.count(),
        this.prisma.crosscheckRequest.count(),
        this.prisma.crosscheckRequest.count({
          where: { eligibilityStatus: 'eligible' }
        }),
        this.prisma.crosscheckRequest.count({
          where: { eligibilityStatus: 'partial' }
        }),
        this.prisma.crosscheckRequest.count({
          where: { eligibilityStatus: 'not_eligible' }
        }),
      ]);

      // Course configuration stats
      const [coursesWithOlevel, coursesWithJamb, coursesWithCutoff] = await Promise.all([
        this.prisma.crosscheckCourse.count({
          where: { olevelRequirements: { some: {} } }
        }),
        this.prisma.crosscheckCourse.count({
          where: { jambSubjects: { some: {} } }
        }),
        this.prisma.crosscheckCourse.count({
          where: { cutoffs: { isNot: null } }
        }),
      ]);

      // Schools with cutoffs
      const schoolsWithCutoffs = await this.prisma.schoolCourseCutoff.groupBy({
        by: ['schoolId'],
        _count: true,
      }).then(result => result.length);

      // Recent checks (last 7 days)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentChecks = await this.prisma.crosscheckRequest.count({
        where: {
          createdAt: { gte: sevenDaysAgo }
        }
      });

      // Top 5 most checked courses (using Prisma, no raw SQL)
      const topCoursesRaw = await this.prisma.crosscheckRequest.groupBy({
        by: ['courseId'],
        _count: { courseId: true },
        orderBy: { _count: { courseId: 'desc' } },
        take: 5,
      });

      const courseIds = topCoursesRaw.map(r => r.courseId);
      const courses = await this.prisma.crosscheckCourse.findMany({
        where: { id: { in: courseIds } },
        select: { id: true, name: true, category: true },
      });

      const topCourses = topCoursesRaw.map(r => ({
        ...courses.find(c => c.id === r.courseId),
        checkCount: r._count.courseId,
      }));

      // Top 5 most checked schools
      const topSchoolsRaw = await this.prisma.crosscheckRequest.groupBy({
        by: ['schoolId'],
        where: { schoolId: { not: null } },
        _count: { schoolId: true },
        orderBy: { _count: { schoolId: 'desc' } },
        take: 5,
      });

      const schoolIds = topSchoolsRaw.map(r => r.schoolId).filter(Boolean);
      const schools = await this.prisma.school.findMany({
        where: { id: { in: schoolIds as string[] } },
        select: { id: true, name: true, category: true, ownership: true },
      });

      const topSchools = topSchoolsRaw.map(r => ({
        ...schools.find(s => s.id === r.schoolId),
        checkCount: r._count.schoolId,
      })).filter(s => s.id);

      // Calculate completion rate
      const completionRate = totalChecks > 0
        ? ((eligibleChecks + partialChecks) / totalChecks) * 100
        : 0;

      // Get checks by day (last 30 days) - using Prisma findMany
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const recentRequests = await this.prisma.crosscheckRequest.findMany({
        where: {
          createdAt: { gte: thirtyDaysAgo }
        },
        select: {
          createdAt: true,
          eligibilityStatus: true
        }
      });

      const checksByDayMap = new Map();
      recentRequests.forEach(request => {
        const date = request.createdAt.toISOString().split('T')[0];
        if (!checksByDayMap.has(date)) {
          checksByDayMap.set(date, {
            date,
            count: 0,
            eligible: 0,
            partial: 0,
            notEligible: 0
          });
        }
        const day = checksByDayMap.get(date);
        day.count++;
        if (request.eligibilityStatus === 'eligible') day.eligible++;
        else if (request.eligibilityStatus === 'partial') day.partial++;
        else if (request.eligibilityStatus === 'not_eligible') day.notEligible++;
      });

      const checksByDay = Array.from(checksByDayMap.values())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 30);

      // Get checks by admission year
      const checksByYearRaw = await this.prisma.crosscheckRequest.groupBy({
        by: ['admissionYearId'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      });

      const yearIdsList = checksByYearRaw.map(r => r.admissionYearId);
      const yearsList = await this.prisma.admissionYear.findMany({
        where: { id: { in: yearIdsList } },
        select: { id: true, year: true, isActive: true },
      });

      const checksByYear = checksByYearRaw.map(r => ({
        year: yearsList.find(y => y.id === r.admissionYearId)?.year,
        isActive: yearsList.find(y => y.id === r.admissionYearId)?.isActive,
        count: r._count.id,
      }));

      return {
        overview: {
          totalSchools,
          activeSchools,
          totalCourses,
          activeCourses,
          totalSubjects,
          activeSubjects,
          totalProfiles,
          totalChecks,
          eligibleChecks,
          partialChecks,
          notEligibleChecks,
          completionRate: Math.round(completionRate),
          recentChecks7Days: recentChecks,
        },
        courseConfiguration: {
          coursesWithOlevel,
          coursesWithJamb,
          coursesWithCutoff,
          fullyConfigured: !!(coursesWithOlevel && coursesWithJamb && coursesWithCutoff),
          schoolsWithCutoffs,
        },
        topPerforming: {
          courses: topCourses,
          schools: topSchools,
        },
        trends: {
          checksByDay,
          checksByYear,
        },
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error in getSystemSummary:', error);
      if (error instanceof Error) {
        throw new Error(`Failed to get system summary: ${error.message}`);
      }
      throw new Error('Failed to get system summary');
    }
  }
}