// /src/crosscheck/services/public.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CheckEligibilityDto } from '../dto/check-eligibility.dto';
import {
  AcademicProfile,
  CrosscheckCourse,
  School,
  AdmissionYear,
  OlevelResult,
  CourseOlevelRequirement,
  JambSubject as UserJambSubject,
  CourseJambSubject
} from '@prisma/client';

// Define types for check results
interface CheckResult {
  passed: boolean;
  message: string;
  details: any;
}

interface OlevelCheckResult extends CheckResult {
  details: {
    fails: string[];
    warnings: string[];
    totalRequirements: number;
    metRequirements: number;
  };
}

// Define SubjectType first
type SubjectType = {
  id: string;
  name: string;
  isGlobalCompulsory: boolean;
  code?: string | null;
  status: boolean;
  createdAt: Date;
  updatedAt: Date;
};

interface JambCheckResult extends CheckResult {
  details: {
    fails: string[];
    totalRequired: number;
    metCount: number;
  };
}

interface CutoffCheckResult extends CheckResult {
  cutoff: number | null;
  details: {
    jambScore: number;
    requiredCutoff: number | null;
    difference: number | null;
  };
}

interface FailReason {
  type: string;
  message: string;
  details: any;
}

interface EligibilityResults {
  isEligible: boolean;
  finalCutoff: number | null;
  failReasons: FailReason[];
  olevel: OlevelCheckResult;
  jamb: JambCheckResult;
  cutoff: CutoffCheckResult;
}

// Extended types for included relations
type ProfileWithRelations = AcademicProfile & {
  olevelResults: (OlevelResult & { subject: SubjectType })[];
  jambSubjects: (UserJambSubject & { subject: SubjectType })[];
};

type CourseWithRelations = CrosscheckCourse & {
  olevelRequirements: (CourseOlevelRequirement & { subject: SubjectType })[];
  jambSubjects: (CourseJambSubject & { subject: SubjectType })[];
  cutoffs: { id: string; courseId: string; recommendedScore: number; createdAt: Date; updatedAt: Date }[];
};

type SchoolWithCategory = School & {
  category: { id: string; name: string; code: string; createdAt: Date; updatedAt: Date };
};

@Injectable()
export class PublicService {
  constructor(private prisma: PrismaService) { }

  async checkEligibility(dto: CheckEligibilityDto) {
    const { profileId, courseId, schoolId, admissionYearId } = dto;

    // Validate inputs
    const [profile, course, admissionYear] = await Promise.all([
      this.prisma.academicProfile.findUnique({
        where: { id: profileId },
        include: {
          olevelResults: {
            include: { subject: true },
          },
          jambSubjects: {
            include: { subject: true },
          },
        },
      }) as Promise<ProfileWithRelations | null>,
      this.prisma.crosscheckCourse.findUnique({
        where: { id: courseId },
        include: {
          olevelRequirements: {
            include: { subject: true },
          },
          jambSubjects: {
            include: { subject: true },
          },
          cutoffs: true,
        },
      }) as Promise<CourseWithRelations | null>,
      this.prisma.admissionYear.findUnique({
        where: { id: admissionYearId },
      }),
    ]);

    if (!profile) throw new NotFoundException('Academic profile not found');
    if (!course) throw new NotFoundException('Course not found');
    if (!admissionYear) throw new NotFoundException('Admission year not found');

    // Check school if provided
    let school: SchoolWithCategory | null = null;
    if (schoolId) {
      school = await this.prisma.school.findUnique({
        where: { id: schoolId },
        include: {
          category: true,
        },
      }) as SchoolWithCategory | null;
      if (!school) throw new NotFoundException('School not found');
    }

    // Perform eligibility checks
    const results = await this.performChecks(profile, course, school, admissionYear);

    // Save crosscheck request
    const crosscheckRequest = await this.prisma.crosscheckRequest.create({
      data: {
        userId: profile.createdByUserId,
        profileId: profile.id,
        courseId: course.id,
        schoolId: school?.id,
        admissionYearId: admissionYear.id,
        finalCutoff: results.finalCutoff,
        eligibilityStatus: results.isEligible ? 'eligible' : 'ineligible',
        failReasons: {
          create: results.failReasons.map(reason => ({
            reasonType: reason.type,
            message: reason.message,
            details: reason.details,
          })),
        },
      },
      include: {
        failReasons: true,
      },
    });

    return {
      ...crosscheckRequest,
      checks: results,
    };
  }

  private async performChecks(
    profile: ProfileWithRelations,
    course: CourseWithRelations,
    school: SchoolWithCategory | null,
    admissionYear: AdmissionYear
  ): Promise<EligibilityResults> {
    const failReasons: FailReason[] = [];
    let isEligible = true;
    let finalCutoff: number | null = null;

    // 1. Check O'Level requirements
    const olevelResult = this.checkOlevelRequirements(profile.olevelResults, course.olevelRequirements);
    if (!olevelResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'olevel',
        message: olevelResult.message,
        details: olevelResult.details,
      });
    }

    // 2. Check JAMB subjects
    const jambResult = this.checkJambSubjects(profile.jambSubjects, course.jambSubjects);
    if (!jambResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'jamb',
        message: jambResult.message,
        details: jambResult.details,
      });
    }

    // 3. Check JAMB score cutoff
    const cutoffResult = await this.checkCutoff(
      profile.jambScore || 0,
      course,
      school,
      admissionYear
    );

    if (!cutoffResult.passed) {
      isEligible = false;
      failReasons.push({
        type: 'cutoff',
        message: cutoffResult.message,
        details: cutoffResult.details,
      });
    }
    finalCutoff = cutoffResult.cutoff;

    return {
      isEligible,
      finalCutoff,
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
    courseSubjects: (CourseJambSubject & { subject: SubjectType })[]
  ): JambCheckResult {
    const fails: string[] = [];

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

  private gradeNumberToText(grade: number): string {
    const grades = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6'];
    return grades[grade - 1] || `Unknown (${grade})`;
  }

  async getUserHistory() {
    // This would get user from JWT token
    // For now, return empty - implement based on your auth system
    return [];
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
}