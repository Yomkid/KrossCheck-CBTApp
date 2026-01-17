// /src/crosscheck/services/status.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StatusService {
  constructor(private prisma: PrismaService) {}

  async getStatus() {
    const [
      subjectsCount,
      coursesCount,
      coursesWithRequirements,
      coursesWithJamb,
      coursesWithCutoff,
      englishSubject,
    ] = await Promise.all([
      this.prisma.olevelSubject.count({ where: { status: true } }),
      this.prisma.crosscheckCourse.count({ where: { status: true } }),
      this.prisma.crosscheckCourse.count({
        where: {
          status: true,
          olevelRequirements: { some: {} },
        },
      }),
      this.prisma.crosscheckCourse.count({
        where: {
          status: true,
          jambSubjects: { some: {} },
        },
      }),
      this.prisma.crosscheckCourse.count({
        where: {
          status: true,
          cutoffs: { isNot: null },
        },
      }),
      this.prisma.olevelSubject.findFirst({
        where: { isGlobalCompulsory: true, status: true },
      }),
    ]);

    // Calculate completion
    const subjectsComplete = subjectsCount >= 15;
    const coursesConfigured = coursesWithRequirements >= coursesCount * 0.8;
    const jambConfigured = coursesWithJamb >= coursesCount * 0.8;
    const cutoffsConfigured = coursesWithCutoff >= coursesCount * 0.8;

    return {
      summary: {
        totalSubjects: subjectsCount,
        totalCourses: coursesCount,
        englishSubjectConfigured: !!englishSubject,
        coursesWithOlevel: coursesWithRequirements,
        coursesWithJamb: coursesWithJamb,
        coursesWithCutoff: coursesWithCutoff,
      },
      status: {
        subjects: subjectsComplete ? 'complete' : subjectsCount >= 10 ? 'warning' : 'missing',
        courses: coursesConfigured ? 'complete' : coursesWithRequirements >= coursesCount * 0.5 ? 'warning' : 'missing',
        jamb: jambConfigured ? 'complete' : coursesWithJamb >= coursesCount * 0.5 ? 'warning' : 'missing',
        cutoffs: cutoffsConfigured ? 'complete' : coursesWithCutoff >= coursesCount * 0.5 ? 'warning' : 'missing',
      },
      missing: {
        englishSubject: !englishSubject,
        coursesWithoutOlevel: coursesCount - coursesWithRequirements,
        coursesWithoutJamb: coursesCount - coursesWithJamb,
        coursesWithoutCutoff: coursesCount - coursesWithCutoff,
      },
    };
  }
}