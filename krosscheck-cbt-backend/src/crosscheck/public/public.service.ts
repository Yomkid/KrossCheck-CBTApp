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

  // /src/crosscheck/public/public.service.ts

  // /src/crosscheck/public/public.service.ts

  async findOrCreateProfile(dto: {
    createdByUserId: string;  // The authenticated user running the check
    profileOwnerId?: string;   // If the profile belongs to an existing user
    fullName?: string;
    jambScore?: number;
    jambYear?: number;
    sittings?: number;
    olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
    jambSubjects?: { subjectId: string; score?: number }[];
    isTemporary?: boolean;  // Mark as temporary for one-off checks
  }): Promise<ProfileWithRelations> {
    const {
      createdByUserId,
      profileOwnerId,
      fullName,
      jambScore,
      jambYear,
      sittings,
      olevelResults,
      jambSubjects,
      isTemporary = false
    } = dto;

    // Scenario 1: Checking for self (authenticated user has a profile)
    if (profileOwnerId && !fullName) {
      // Find the user's own profile for this JAMB year
      const existingProfile = await this.prisma.academicProfile.findFirst({
        where: {
          createdByUserId: profileOwnerId,
          jambYear: jambYear || undefined,
          // Not temporary - this is their permanent profile
          isTemporary: false,
        },
        orderBy: { createdAt: 'desc' },
        include: {
          olevelResults: { include: { subject: true } },
          jambSubjects: { include: { subject: true } },
        },
      });

      if (existingProfile) {
        // Optionally update with new data
        return existingProfile as ProfileWithRelations;
      }
    }

    // Scenario 2: Checking for someone else (sibling, friend, etc.)
    // Check if we already have a profile for this person with same name and JAMB year
    if (fullName && !profileOwnerId) {
      const existingProfile = await this.prisma.academicProfile.findFirst({
        where: {
          createdByUserId,
          fullName,
          jambYear: jambYear || undefined,
        },
        orderBy: { createdAt: 'desc' },
        include: {
          olevelResults: { include: { subject: true } },
          jambSubjects: { include: { subject: true } },
        },
      });

      if (existingProfile && !isTemporary) {
        return existingProfile as ProfileWithRelations;
      }
    }

    // Create new profile
    const profile = await this.prisma.academicProfile.create({
      data: {
        createdByUserId,
        userId: profileOwnerId || null,  // Link to user account if applicable
        fullName: fullName || null,
        jambScore: jambScore || null,
        jambYear: jambYear || null,
        sittings: sittings || 1,
        isTemporary: isTemporary || (!fullName && !profileOwnerId), // Mark as temporary if no name provided
        olevelResults: olevelResults ? {
          create: olevelResults.map(r => ({
            subjectId: r.subjectId,
            grade: r.grade,
            sitting: r.sitting || 1,
          })),
        } : undefined,
        jambSubjects: jambSubjects ? {
          create: jambSubjects.map(s => ({
            subjectId: s.subjectId,
            score: s.score || null,
          })),
        } : undefined,
      },
      include: {
        olevelResults: { include: { subject: true } },
        jambSubjects: { include: { subject: true } },
      },
    });

    return profile as ProfileWithRelations;
  }
  // Update the checkEligibility method - Fix the school variable type
  async checkEligibility(dto: CheckEligibilityDto & { userId?: string }): Promise<EligibilityResponse> {
    const { profileId, courseId, schoolId, admissionYearId, userId } = dto;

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

    // ✅ Use the profile's owner if userId not supplied
    const resolvedUserId = userId || profile.createdByUserId;

    // FIX: Properly type the school variable
    let school: SchoolWithCategory | null = null;
    if (schoolId) {
      school = await this.prisma.school.findUnique({
        where: { id: schoolId },
        include: { category: true },
      }) as SchoolWithCategory;

      if (!school) throw new NotFoundException('School not found');
    }

    const schoolOverrides = schoolId
      ? await this.prisma.schoolCourseSubjectOverride.findMany({ where: { schoolId, courseId } })
      : [];

    // ✅ Auto-calculate JAMB score from subjects if not set on profile
    let jambScore = profile.jambScore || 0;
    if (!profile.jambScore && profile.jambSubjects.length > 0) {
      jambScore = profile.jambSubjects.reduce((sum, s) => sum + (s.score || 0), 0);
    }

    // Use auto-calculated score in checks
    const profileWithScore = { ...profile, jambScore };

    const results = await this.performChecks(
      profileWithScore as ProfileWithRelations,
      course,
      school,
      admissionYear,
      schoolOverrides,
    );

    // FIX: Use optional chaining with proper null check
    const crosscheckRequest = await this.prisma.crosscheckRequest.create({
      data: {
        userId: resolvedUserId,
        profileId: profile.id,
        courseId: course.id,
        schoolId: school?.id || null, // FIX: Provide null fallback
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
      include: {
        failReasons: true,
        // ✅ Include profile, course, school details in result
        profile: { include: { olevelResults: { include: { subject: true } }, jambSubjects: { include: { subject: true } } } },
        course: true,
        school: true,
        year: true,
      },
    });

    return {
      ...crosscheckRequest,
      eligibilityStatus: crosscheckRequest.eligibilityStatus as EligibilityStatus,
      checks: results,
      // Add these for frontend display
      courseRequirements: {
        olevel: course.olevelRequirements.map(r => ({
          subjectId: r.subjectId,
          subjectName: r.subject.name,
          isCompulsory: r.isCompulsory,
          minGrade: r.minGrade,
        })),
        jamb: course.jambSubjects.map(s => ({
          subjectId: s.subjectId,
          subjectName: s.subject.name,
          isCompulsory: s.isCompulsory,
        })),
      },
      studentData: {
        olevel: profile.olevelResults.map(r => ({
          subjectId: r.subjectId,
          subjectName: r.subject.name,
          grade: r.grade,
        })),
        jamb: profile.jambSubjects.map(s => ({
          subjectId: s.subjectId,
          subjectName: s.subject.name,
          score: s.score,
        })),
      },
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
    // ✅ ADD THIS CHECK AT THE BEGINNING
    if (courseRequirements.length === 0) {
      return {
        passed: false,
        message: 'O\'Level requirements not configured for this course',
        details: {
          fails: ['Course O\'Level requirements have not been set up yet'],
          warnings: [],
          totalRequirements: 0,
          metRequirements: 0,
        },
      };
    }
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
      message: passed ? 'Congrats! O\'Level requirements met' : 'Sorry, O\'Level requirements not met',
      details: {
        fails,
        warnings,
        totalRequirements: courseRequirements.length,
        metRequirements: courseRequirements.length - fails.length,
      },
    };
  }

  // Update the checkJambSubjects method
  // /src/crosscheck/public/public.service.ts

  // private checkJambSubjects(
  //   studentSubjects: (UserJambSubject & { subject: SubjectType })[],
  //   courseSubjects: (CourseJambSubject & { subject: SubjectType })[],
  //   schoolOverrides?: SchoolCourseSubjectOverride[]
  // ): JambCheckResult {
  //   const fails: string[] = [];

  //   // If no course subjects configured, return appropriate message
  //   if (courseSubjects.length === 0) {
  //     return {
  //       passed: false,
  //       message: 'JAMB subject requirements not configured for this course',
  //       details: {
  //         fails: ['Course JAMB subject requirements have not been set up yet'],
  //         totalRequired: 0,
  //         metCount: 0,
  //       },
  //     };
  //   }

  //   // If school has overrides, apply them on top of course requirements
  //   if (schoolOverrides && schoolOverrides.length > 0) {
  //     for (const override of schoolOverrides) {
  //       const studentHasSubject = studentSubjects.some(
  //         s => s.subjectId === override.subjectId
  //       );

  //       if (override.ruleType === 'required' && !studentHasSubject) {
  //         fails.push(`Required by school: subject not in your JAMB combination`);
  //       }
  //       if (override.ruleType === 'forbidden' && studentHasSubject) {
  //         fails.push(`Forbidden by school: remove this subject from your combination`);
  //       }
  //     }
  //   }

  //   // Separate compulsory vs optional
  //   const compulsorySubjects = courseSubjects.filter(s => s.isCompulsory);
  //   const optionalSubjects = courseSubjects.filter(s => !s.isCompulsory);

  //   // Check English (if it's compulsory)
  //   const englishSubject = compulsorySubjects.find(s => s.subject.isGlobalCompulsory);
  //   if (englishSubject) {
  //     const hasEnglish = studentSubjects.some(s => s.subjectId === englishSubject.subjectId);
  //     if (!hasEnglish) {
  //       fails.push('Missing English subject in JAMB');
  //     }
  //   }

  //   // Check all other compulsory subjects
  //   const otherCompulsory = compulsorySubjects.filter(s => !s.subject.isGlobalCompulsory);
  //   for (const subject of otherCompulsory) {
  //     const hasSubject = studentSubjects.some(s => s.subjectId === subject.subjectId);
  //     if (!hasSubject) {
  //       fails.push(`Missing compulsory subject: ${subject.subject.name}`);
  //     }
  //   }

  //   // Check group requirements
  //   const groupedSubjects = courseSubjects.reduce((acc: Record<string, typeof courseSubjects>, sub) => {
  //     const groupKey = sub.groupKey || 'individual';
  //     if (!acc[groupKey]) acc[groupKey] = [];
  //     acc[groupKey].push(sub);
  //     return acc;
  //   }, {});

  //   for (const [groupKey, subjects] of Object.entries(groupedSubjects)) {
  //     if (groupKey !== 'individual') {
  //       const match = groupKey.match(/ANY_(\d+)/);
  //       const requiredCount = match ? parseInt(match[1]) : 1;

  //       const matchingSubjects = subjects.filter(sub =>
  //         studentSubjects.some(s => s.subjectId === sub.subjectId)
  //       );

  //       if (matchingSubjects.length < requiredCount) {
  //         const subjectNames = subjects.map(s => s.subject.name).join(', ');
  //         fails.push(`Need ${requiredCount} from: ${subjectNames} (got ${matchingSubjects.length})`);
  //       }
  //     }
  //   }

  //   const passed = fails.length === 0;
  //   return {
  //     passed,
  //     message: passed ? 'JAMB subjects requirements met' : 'Failed JAMB subjects requirements',
  //     details: {
  //       fails,
  //       totalRequired: compulsorySubjects.length,
  //       metCount: compulsorySubjects.length - fails.length,
  //     },
  //   };
  // }

  private checkJambSubjects(
    studentSubjects: (UserJambSubject & { subject: SubjectType })[],
    courseSubjects: (CourseJambSubject & { subject: SubjectType })[],
    schoolOverrides?: SchoolCourseSubjectOverride[]
  ): JambCheckResult {
    const fails: string[] = [];
    const optionalMatches: string[] = []; // Track optional subjects that were matched

    // If no course subjects configured, return appropriate message
    if (courseSubjects.length === 0) {
      return {
        passed: false,
        message: 'JAMB subject requirements not configured for this course',
        details: {
          fails: ['Course JAMB subject requirements have not been set up yet'],
          totalRequired: 0,
          metCount: 0,
        },
      };
    }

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

    // Separate compulsory vs optional
    const compulsorySubjects = courseSubjects.filter(s => s.isCompulsory);
    const optionalSubjects = courseSubjects.filter(s => !s.isCompulsory);

    // Check optional subjects (for display purposes - doesn't affect eligibility)
    for (const opt of optionalSubjects) {
      const hasSubject = studentSubjects.some(s => s.subjectId === opt.subjectId);
      if (hasSubject) {
        optionalMatches.push(opt.subject.name);
      }
    }

    // Check English (if it's compulsory)
    const englishSubject = compulsorySubjects.find(s => s.subject.isGlobalCompulsory);
    if (englishSubject) {
      const hasEnglish = studentSubjects.some(s => s.subjectId === englishSubject.subjectId);
      if (!hasEnglish) {
        fails.push('Missing English subject in JAMB');
      }
    }

    // Check all other compulsory subjects
    const otherCompulsory = compulsorySubjects.filter(s => !s.subject.isGlobalCompulsory);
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
          fails.push(`Need ${requiredCount} from: ${subjectNames} (got ${matchingSubjects.length})`);
        }
      }
    }

    const passed = fails.length === 0;
    return {
      passed,
      message: passed ? 'JAMB subjects requirements met' : 'Failed JAMB subjects requirements',
      details: {
        fails,
        totalRequired: compulsorySubjects.length,
        metCount: compulsorySubjects.length - fails.length,
        optionalMatches, // Add this for UI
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

  async getCrosscheckResult(id: string, userId?: string) {
    const result = await this.prisma.crosscheckRequest.findUnique({
      where: { id },
      include: {
        course: true,
        school: true,
        year: true,
        failReasons: true,
        // ✅ Include full profile with subject names
        profile: {
          include: {
            createdBy: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
            olevelResults: { include: { subject: true } },
            jambSubjects: { include: { subject: true } },
          },
        },
      },
    });

    if (!result) throw new NotFoundException('Crosscheck result not found');

    // Optional: ensure only the owner can see it
    // if (userId && result.userId !== userId) throw new ForbiddenException();

    return result;
  }

  // /src/crosscheck/public/public.service.ts
  // Add these methods to your existing PublicService class

  // 1. JAMB Only Check - Find courses that match JAMB subject combination
  // /src/crosscheck/public/public.service.ts

  // /src/crosscheck/public/public.service.ts

  // /src/crosscheck/public/public.service.ts

  async checkJambOnly(dto: JambOnlyCheckDto) {
    const { jambSubjects, jambScore, schoolId, admissionYearId } = dto;

    console.log('=== JAMB Only Check Started ===');
    console.log('Input JAMB Subjects:', jambSubjects);
    console.log('JAMB Score:', jambScore);
    console.log('School ID:', schoolId);

    // Get all active courses
    const courses = await this.prisma.crosscheckCourse.findMany({
      where: { status: true },
      include: {
        jambSubjects: {
          include: {
            subject: true
          }
        },
        cutoffs: true,
      },
    });

    console.log(`Found ${courses.length} active courses`);

    const results: {
      course: { id: string; name: string; category: string };
      jambMatch: {
        matched: boolean;
        matchedSubjects: string[];
        missingSubjects: string[];
        extraSubjects: string[];
        details?: string;
      };
      cutoff: { passed: boolean; required: number | null; hasScore: boolean };
      eligible: boolean;
      notConfigured?: boolean;
    }[] = [];

    for (const course of courses) {
      console.log(`\n--- Checking course: ${course.name} (${course.id}) ---`);
      console.log(`Course has ${course.jambSubjects.length} JAMB subjects configured`);

      // Handle courses with no JAMB subjects configured
      if (course.jambSubjects.length === 0) {
        console.log(`⚠ Course has no JAMB subjects configured - marking as not configured`);
        results.push({
          course: {
            id: course.id,
            name: course.name,
            category: course.category,
          },
          jambMatch: {
            matched: false,
            matchedSubjects: [],
            missingSubjects: [],
            extraSubjects: [],
            details: 'Course JAMB requirements not configured',
          },
          cutoff: {
            passed: false,
            required: null,
            hasScore: !!jambScore,
          },
          eligible: false,
          notConfigured: true,
        });
        continue;
      }

      // Log course requirements
      const compulsorySubjects = course.jambSubjects.filter(cs => cs.isCompulsory === true);
      const optionalSubjects = course.jambSubjects.filter(cs => cs.isCompulsory === false || cs.isCompulsory === null);

      console.log(`Course requires ${compulsorySubjects.length} compulsory subjects:`);
      compulsorySubjects.forEach(cs => {
        console.log(`  - ${cs.subject?.name} (compulsory)`);
      });
      console.log(`Course has ${optionalSubjects.length} optional subjects:`);
      optionalSubjects.forEach(cs => {
        console.log(`  - ${cs.subject?.name} (optional)`);
      });

      // Check JAMB subjects match course requirements
      const jambMatch = this.checkJambSubjectMatch(
        jambSubjects.map(s => ({ subjectId: s.subjectId })),
        course.jambSubjects
      );

      console.log(`JAMB Match result: ${jambMatch.matched ? 'YES' : 'NO'}`);
      if (!jambMatch.matched) {
        console.log(`Missing subjects: ${jambMatch.missingSubjects.length}`);
      }

      // Check cutoff if score provided
      let cutoffPassed = false;
      let requiredCutoff: number | null = null;

      if (jambScore && jambScore > 0) {
        console.log(`Checking cutoff for score: ${jambScore}`);

        // Get appropriate cutoff
        if (schoolId) {
          const schoolCutoff = await this.prisma.schoolCourseCutoff.findFirst({
            where: { schoolId, courseId: course.id, admissionYearId },
          });
          if (schoolCutoff && schoolCutoff.cutoffScore !== null) {
            requiredCutoff = schoolCutoff.cutoffScore;
            cutoffPassed = jambScore >= requiredCutoff!;
            console.log(`School cutoff: ${requiredCutoff} - ${cutoffPassed ? 'PASSED' : 'FAILED'}`);
          }
        }

        // If no school cutoff, check course benchmark
        if (requiredCutoff === null && course.cutoffs?.[0]?.recommendedScore) {
          requiredCutoff = course.cutoffs[0].recommendedScore;
          cutoffPassed = jambScore >= requiredCutoff!;
          console.log(`Course benchmark: ${requiredCutoff} - ${cutoffPassed ? 'PASSED' : 'FAILED'}`);
        }

        // If still no cutoff found, consider it passed (no restriction)
        if (requiredCutoff === null) {
          cutoffPassed = true;
          console.log(`No cutoff found - automatically PASSED`);
        }
      } else {
        // If no JAMB score provided, cutoff is considered passed (just show matching)
        cutoffPassed = true;
        console.log(`No JAMB score provided - cutoff automatically PASSED`);
      }

      // Eligibility requires BOTH subject match AND cutoff pass
      const eligible = jambMatch.matched && cutoffPassed;

      console.log(`Final eligibility: ${eligible ? 'ELIGIBLE ✅' : 'NOT ELIGIBLE ❌'}`);
      console.log(`  - Subjects matched: ${jambMatch.matched}`);
      console.log(`  - Cutoff passed: ${cutoffPassed}`);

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
          details: jambMatch.details,
        },
        cutoff: {
          passed: cutoffPassed,
          required: requiredCutoff,
          hasScore: !!jambScore && jambScore > 0,
        },
        eligible,
        notConfigured: false,
      });
    }

    // Sort with proper priority
    results.sort((a, b) => {
      // Eligible courses first
      if (a.eligible && !b.eligible) return -1;
      if (!a.eligible && b.eligible) return 1;
      // Then configured but not eligible
      if (!a.notConfigured && b.notConfigured) return -1;
      if (a.notConfigured && !b.notConfigured) return 1;
      return 0;
    });

    console.log(`\n=== JAMB Only Check Complete ===`);
    console.log(`Total results: ${results.length}`);
    console.log(`Eligible courses: ${results.filter(r => r.eligible).length}`);

    return results;
  }
  // 2. O'Level Only Check - Find courses where O'Level meets requirements
  // /src/crosscheck/public/public.service.ts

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
      notConfigured?: boolean;
    }[] = [];

    for (const course of courses) {
      // FIX: Skip courses with no O'Level requirements configured
      if (course.olevelRequirements.length === 0) {
        results.push({
          course: {
            id: course.id,
            name: course.name,
            category: course.category,
          },
          olevelCheck: {
            passed: false,
            fails: ['Course O\'Level requirements not configured'],
            warnings: [],
            metRequirements: 0,
            totalRequirements: 0,
          },
          eligible: false,
          notConfigured: true,
        });
        continue;
      }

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
        notConfigured: false,
      });
    }

    // Sort with priority
    results.sort((a, b) => {
      if (a.eligible && !b.eligible) return -1;
      if (!a.eligible && b.eligible) return 1;
      if (a.notConfigured && !b.notConfigured) return 1;
      if (!a.notConfigured && b.notConfigured) return -1;
      return 0;
    });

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
  // /src/crosscheck/public/public.service.ts

  // FIXED: Proper JAMB subject matching logic
  // /src/crosscheck/public/public.service.ts

  // FIXED: More strict JAMB subject matching with better debugging
  private checkJambSubjectMatch(
    studentSubjects: { subjectId: string }[],
    courseSubjects: any[]
  ): {
    matched: boolean;
    matchedSubjects: string[];
    missingSubjects: string[];
    extraSubjects: string[];
    details?: string; // Added for debugging
  } {
    const studentSubjectIds = new Set(studentSubjects.map(s => s.subjectId));

    // Separate compulsory vs optional subjects
    const compulsorySubjects = courseSubjects.filter(cs => cs.isCompulsory === true);
    const optionalSubjects = courseSubjects.filter(cs => cs.isCompulsory === false || cs.isCompulsory === null);

    const missingSubjects: string[] = [];
    const matchedSubjects: string[] = [];
    const extraSubjects: string[] = [];

    // CRITICAL: Check ALL compulsory subjects must be present
    for (const req of compulsorySubjects) {
      const subjectId = req.subjectId;
      const subjectName = req.subject?.name || 'Unknown';

      if (studentSubjectIds.has(subjectId)) {
        matchedSubjects.push(subjectId);
        console.log(`Found compulsory subject: ${subjectName}`);
      } else {
        missingSubjects.push(subjectId);
        console.log(`Missing compulsory subject: ${subjectName}`);
      }
    }

    // Check optional subjects (these are nice-to-have but not required)
    for (const opt of optionalSubjects) {
      const subjectName = opt.subject?.name || 'Unknown';
      if (studentSubjectIds.has(opt.subjectId)) {
        matchedSubjects.push(opt.subjectId);
        console.log(`Found optional subject: ${subjectName}`);
      } else {
        console.log(`Missing optional subject: ${subjectName} (not required)`);
      }
    }

    // Check for extra subjects
    for (const studentId of studentSubjectIds) {
      const isRequired = compulsorySubjects.some(cs => cs.subjectId === studentId);
      const isOptional = optionalSubjects.some(os => os.subjectId === studentId);
      if (!isRequired && !isOptional) {
        extraSubjects.push(studentId);
        console.log(`! Extra subject not in course requirements: ${studentId}`);
      }
    }

    // FIX: Only matched if NO missing compulsory subjects
    const matched = missingSubjects.length === 0;

    console.log(`Match result: ${matched ? 'ELIGIBLE' : 'NOT ELIGIBLE'} - Missing ${missingSubjects.length} compulsory subjects`);

    return {
      matched,
      matchedSubjects,
      missingSubjects,
      extraSubjects,
      details: matched ? 'All compulsory subjects matched' : `Missing ${missingSubjects.length} compulsory subject(s)`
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

  //:::::::: Helper: Group results by category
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


  // In public.service.ts

  async getSchool(id: string) {
    // Fetch school with category
    const school = await this.prisma.school.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!school) {
      throw new NotFoundException('School not found');
    }

    // Get counts using separate queries
    const [coursesCount, cutoffsCount, crosscheckRequestsCount] = await Promise.all([
      this.prisma.schoolCourse.count({
        where: { schoolId: id },
      }),
      this.prisma.schoolCourseCutoff.count({
        where: { schoolId: id },
      }),
      this.prisma.crosscheckRequest.count({
        where: { schoolId: id },
      }),
    ]);

    // Return school with counts attached
    return {
      ...school,
      _count: {
        courses: coursesCount,
        cutoffs: cutoffsCount,
        crosscheckRequests: crosscheckRequestsCount,
      }
    };
  }


  // ============================================
  // SCHOOL CATEGORIES
  // ============================================

  async getSchoolCategories() {
    const categories = await this.prisma.schoolCategory.findMany({
      include: {
        _count: {
          select: { schools: true }
        }
      },
      orderBy: { name: 'asc' }
    });
    return categories;
  }

  async getSchoolCategory(id: string) {
    const category = await this.prisma.schoolCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { schools: true }
        }
      }
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  async createSchoolCategory(dto: { name: string; code: string }) {
    // Check if code already exists
    const existing = await this.prisma.schoolCategory.findUnique({
      where: { code: dto.code.toUpperCase() }
    });
    if (existing) {
      throw new BadRequestException(`Category with code ${dto.code} already exists`);
    }

    const category = await this.prisma.schoolCategory.create({
      data: {
        name: dto.name,
        code: dto.code.toUpperCase(),
      }
    });
    return category;
  }

  async updateSchoolCategory(id: string, dto: { name?: string; code?: string }) {
    // If code is being updated, check for duplicates
    if (dto.code) {
      const existing = await this.prisma.schoolCategory.findFirst({
        where: {
          code: dto.code.toUpperCase(),
          NOT: { id }
        }
      });
      if (existing) {
        throw new BadRequestException(`Category with code ${dto.code} already exists`);
      }
    }

    const category = await this.prisma.schoolCategory.update({
      where: { id },
      data: {
        name: dto.name,
        code: dto.code ? dto.code.toUpperCase() : undefined,
      }
    });
    return category;
  }

  async deleteSchoolCategory(id: string) {
    // Check if category has schools
    const category = await this.prisma.schoolCategory.findUnique({
      where: { id },
      include: {
        _count: { select: { schools: true } }
      }
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category._count.schools > 0) {
      throw new BadRequestException('Cannot delete category with existing schools');
    }

    await this.prisma.schoolCategory.delete({ where: { id } });
    return { success: true };
  }


  // ============================================
  // USER PROFILE METHODS
  // ============================================

  async getOrCreateUserProfile(userId: string) {
    // Try to find existing profile
    let profile = await this.prisma.academicProfile.findFirst({
      where: {
        createdByUserId: userId,
        userId: userId,
        isTemporary: false,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        olevelResults: { include: { subject: true } },
        jambSubjects: { include: { subject: true } },
      },
    });

    // If no profile exists, create one
    if (!profile) {
      // Get user details
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, lastName: true, email: true },
      });

      profile = await this.prisma.academicProfile.create({
        data: {
          createdByUserId: userId,
          userId: userId,
          fullName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
          isTemporary: false,
        },
        include: {
          olevelResults: { include: { subject: true } },
          jambSubjects: { include: { subject: true } },
        },
      });
    }

    return profile;
  }

  async updateUserProfile(
    userId: string,
    dto: {
      fullName?: string;
      jambScore?: number;
      jambYear?: number;
      sittings?: number;
      olevelResults?: { subjectId: string; grade: number; sitting?: number }[];
      jambSubjects?: { subjectId: string; score?: number }[];
    }
  ) {
    // First get or create the profile
    const existingProfile = await this.getOrCreateUserProfile(userId);

    // Auto-calculate JAMB score from subjects if provided and no manual score
    let jambScore = dto.jambScore;
    if (!jambScore && dto.jambSubjects && dto.jambSubjects.length > 0) {
      jambScore = dto.jambSubjects.reduce((sum, s) => sum + (s.score || 0), 0);
    }

    // Update the profile
    const updatedProfile = await this.prisma.academicProfile.update({
      where: { id: existingProfile.id },
      data: {
        fullName: dto.fullName,
        jambScore: jambScore,
        jambYear: dto.jambYear,
        sittings: dto.sittings,
        // Update O'Level results (replace all)
        olevelResults: dto.olevelResults ? {
          deleteMany: {},
          create: dto.olevelResults.map(r => ({
            subjectId: r.subjectId,
            grade: r.grade,
            sitting: r.sitting || 1,
          })),
        } : undefined,
        // Update JAMB subjects (replace all)
        jambSubjects: dto.jambSubjects ? {
          deleteMany: {},
          create: dto.jambSubjects.map(s => ({
            subjectId: s.subjectId,
            score: s.score || null,
          })),
        } : undefined,
      },
      include: {
        olevelResults: { include: { subject: true } },
        jambSubjects: { include: { subject: true } },
      },
    });

    return updatedProfile;
  }
}