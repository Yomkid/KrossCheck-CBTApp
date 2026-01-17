// /src/crosscheck/services/courses.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { QueryCoursesDto } from '../dto/query-courses.dto';
import { OlevelRequirementDto } from '../dto/olevel-requirement.dto';
import { JambSubjectDto } from '../dto/jamb-subject.dto';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) { }

  async list(query: QueryCoursesDto) {
    const { search, category, status, page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status === 'active') {
      where.status = true;
    } else if (status === 'inactive') {
      where.status = false;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    const [items, total] = await Promise.all([
      this.prisma.crosscheckCourse.findMany({
        where,
        include: {
          _count: {
            select: {
              olevelRequirements: true,
              jambSubjects: true,
              // ✅ Remove cutoffs from _count
            },
          },
          cutoffs: true, // ✅ Include actual cutoff data
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.crosscheckCourse.count({ where }),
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

  async findOne(id: string) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id },
      include: {
        olevelRequirements: {
          include: { subject: true },
        },
        jambSubjects: {
          include: { subject: true },
        },
        cutoffs: true,
        _count: {
          select: {
            schoolCourses: true,
            crosscheckRequests: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  async create(dto: CreateCourseDto) {
    return this.prisma.crosscheckCourse.create({
      data: {
        name: dto.name,
        category: dto.category,
        description: dto.description,
        status: dto.status ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateCourseDto) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.crosscheckCourse.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            schoolCourses: true,
            crosscheckRequests: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (course._count.schoolCourses > 0 || course._count.crosscheckRequests > 0) {
      throw new BadRequestException('Cannot delete course that is in use');
    }

    // Delete related records in transaction
    return this.prisma.$transaction(async (tx) => {
      await tx.courseOlevelRequirement.deleteMany({
        where: { courseId: id },
      });

      await tx.courseJambSubject.deleteMany({
        where: { courseId: id },
      });

      await tx.courseCutoff.deleteMany({
        where: { courseId: id },
      });

      return tx.crosscheckCourse.delete({
        where: { id },
      });
    });
  }

  async getOlevelRequirements(courseId: string) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.courseOlevelRequirement.findMany({
      where: { courseId },
      include: { subject: true },
      orderBy: [{ isCompulsory: 'desc' }, { subject: { name: 'asc' } }],
    });
  }

  async updateOlevelRequirements(courseId: string, requirements: OlevelRequirementDto[]) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Get English subject
    const englishSubject = await this.prisma.olevelSubject.findFirst({
      where: { isGlobalCompulsory: true },
    });

    // Validate requirements
    if (!Array.isArray(requirements) || requirements.length === 0) {
      throw new BadRequestException('Requirements cannot be empty');
    }

    // Check for English
    if (englishSubject) {
      const hasEnglish = requirements.find(r => r.subjectId === englishSubject.id);
      if (!hasEnglish) {
        throw new BadRequestException('English subject must be included');
      }
      if (!hasEnglish.isCompulsory) {
        throw new BadRequestException('English subject must be compulsory');
      }
    }

    // Minimum 5 subjects
    if (requirements.length < 5) {
      throw new BadRequestException('Minimum 5 subjects required');
    }

    // Validate all subjects exist
    const subjectIds = requirements.map(r => r.subjectId);
    const subjects = await this.prisma.olevelSubject.findMany({
      where: {
        id: { in: subjectIds },
        status: true,
      },
    });

    if (subjects.length !== subjectIds.length) {
      const foundIds = subjects.map(s => s.id);
      const missingIds = subjectIds.filter(id => !foundIds.includes(id));
      throw new BadRequestException(`Invalid subject IDs: ${missingIds.join(', ')}`);
    }

    // Update in transaction
    return this.prisma.$transaction(async (tx) => {
      await tx.courseOlevelRequirement.deleteMany({
        where: { courseId },
      });

      await tx.courseOlevelRequirement.createMany({
        data: requirements.map(req => ({
          courseId,
          subjectId: req.subjectId,
          minGrade: req.minGrade,
          isCompulsory: req.isCompulsory || false,
          groupKey: req.groupKey,
        })),
      });

      return this.getOlevelRequirements(courseId);
    });
  }

  async getJambSubjects(courseId: string) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.courseJambSubject.findMany({
      where: { courseId },
      include: { subject: true },
      orderBy: [{ isCompulsory: 'desc' }, { subject: { name: 'asc' } }],
    });
  }

  async updateJambSubjects(courseId: string, subjects: JambSubjectDto[]) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Must have exactly 4 subjects
    if (!Array.isArray(subjects) || subjects.length !== 4) {
      throw new BadRequestException('Exactly 4 JAMB subjects required');
    }

    // Get English subject
    const englishSubject = await this.prisma.olevelSubject.findFirst({
      where: { isGlobalCompulsory: true },
    });

    if (!englishSubject) {
      throw new BadRequestException('English subject not found in system');
    }

    // Check English is included and compulsory
    const hasEnglish = subjects.find(s => s.subjectId === englishSubject.id);
    if (!hasEnglish) {
      throw new BadRequestException('English subject must be included');
    }
    if (!hasEnglish.isCompulsory) {
      throw new BadRequestException('English subject must be compulsory');
    }

    // Validate all subjects exist
    const subjectIds = subjects.map(s => s.subjectId);
    const existingSubjects = await this.prisma.olevelSubject.findMany({
      where: {
        id: { in: subjectIds },
        status: true,
      },
    });

    if (existingSubjects.length !== subjectIds.length) {
      const foundIds = existingSubjects.map(s => s.id);
      const missingIds = subjectIds.filter(id => !foundIds.includes(id));
      throw new BadRequestException(`Invalid subject IDs: ${missingIds.join(', ')}`);
    }

    // Update in transaction
    return this.prisma.$transaction(async (tx) => {
      await tx.courseJambSubject.deleteMany({
        where: { courseId },
      });

      await tx.courseJambSubject.createMany({
        data: subjects.map((sub, index) => ({
          courseId,
          subjectId: sub.subjectId,
          isCompulsory: sub.isCompulsory || false,
          groupKey: sub.groupKey,
          order: index,
        })),
      });

      return this.getJambSubjects(courseId);
    });
  }

  async getCutoff(courseId: string) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.courseCutoff.findUnique({
      where: { courseId },
    });
  }

  async updateCutoff(courseId: string, recommendedScore: number) {
    const course = await this.prisma.crosscheckCourse.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (recommendedScore < 0 || recommendedScore > 400) {
      throw new BadRequestException('Score must be between 0 and 400');
    }

    return this.prisma.courseCutoff.upsert({
      where: { courseId },
      update: { recommendedScore },
      create: {
        courseId,
        recommendedScore,
      },
    });
  }
}