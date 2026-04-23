// /src/crosscheck/schools/schools.service.ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSchoolDto } from '../dto/create-school.dto';
import { UpdateSchoolDto } from '../dto/update-school.dto';
import { QuerySchoolsDto } from '../dto/query-schools.dto';
import { UpdateSchoolCategoryDto } from '../dto/update-school-category.dto';
import { CreateSchoolCategoryDto } from '../dto/create-school-category.dto';

@Injectable()
export class SchoolsService {
    constructor(private prisma: PrismaService) { }

    async list(query: QuerySchoolsDto) {
        const { search, categoryId, status, page = 1, limit = 20 } = query;
        const skip = (page - 1) * limit;

        const where: any = {};
        if (search) {
            where.name = { contains: search, mode: 'insensitive' };
        }
        if (categoryId) {
            where.categoryId = categoryId;
        }
        if (status !== undefined) {
            where.status = status;
        }

        const [items, total] = await Promise.all([
            this.prisma.school.findMany({
                where,
                include: { category: true },
                skip,
                take: limit,
                orderBy: { name: 'asc' },
            }),
            this.prisma.school.count({ where }),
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
        const school = await this.prisma.school.findUnique({
            where: { id },
            include: { category: true },
        });
        if (!school) throw new NotFoundException('School not found');
        return school;
    }

    async create(dto: CreateSchoolDto) {
        return this.prisma.school.create({
            data: {
                name: dto.name,
                categoryId: dto.categoryId,
                ownership: dto.ownership,
                status: dto.status ?? true,
            },
            include: { category: true },
        });
    }

    async update(id: string, dto: UpdateSchoolDto) {
        await this.findOne(id);
        return this.prisma.school.update({
            where: { id },
            data: dto,
            include: { category: true },
        });
    }

    async remove(id: string) {
        await this.findOne(id);
        return this.prisma.school.delete({ where: { id } });
    }



    // ============================================================
    // SCHOOL CATEGORIES CRUD
    // ============================================================

    async listCategories() {
        return this.prisma.schoolCategory.findMany({
            orderBy: { name: 'asc' },
        });
    }

    async findOneCategory(id: string) {
        const category = await this.prisma.schoolCategory.findUnique({
            where: { id },
            include: {
                schools: {
                    select: { id: true, name: true, status: true },
                },
            },
        });
        if (!category) throw new NotFoundException('School category not found');
        return category;
    }

    async createCategory(dto: CreateSchoolCategoryDto) {
        // Check if code already exists
        const existing = await this.prisma.schoolCategory.findUnique({
            where: { code: dto.code.toUpperCase() },
        });
        if (existing) {
            throw new ConflictException(`Category with code ${dto.code} already exists`);
        }

        return this.prisma.schoolCategory.create({
            data: {
                name: dto.name,
                code: dto.code.toUpperCase(),
            },
        });
    }

    async updateCategory(id: string, dto: UpdateSchoolCategoryDto) {
        await this.findOneCategory(id);

        // If updating code, check for duplicates
        if (dto.code) {
            const existing = await this.prisma.schoolCategory.findFirst({
                where: {
                    code: dto.code.toUpperCase(),
                    NOT: { id },
                },
            });
            if (existing) {
                throw new ConflictException(`Category with code ${dto.code} already exists`);
            }
        }

        return this.prisma.schoolCategory.update({
            where: { id },
            data: {
                name: dto.name,
                code: dto.code ? dto.code.toUpperCase() : undefined,
            },
        });
    }

    async removeCategory(id: string) {
        const category = await this.findOneCategory(id);

        // Check if category has any schools
        const schoolCount = await this.prisma.school.count({
            where: { categoryId: id },
        });

        if (schoolCount > 0) {
            throw new ConflictException(
                `Cannot delete category with ${schoolCount} school(s) assigned. Remove or reassign schools first.`,
            );
        }

        // Also check if category has any JAMB general cutoffs
        const cutoffCount = await this.prisma.jambGeneralCutoff.count({
            where: { schoolCategoryId: id },
        });

        if (cutoffCount > 0) {
            throw new ConflictException(
                `Cannot delete category with ${cutoffCount} JAMB cutoff(s) assigned. Remove cutoffs first.`,
            );
        }

        return this.prisma.schoolCategory.delete({
            where: { id },
        });
    }



    // In schools.service.ts, add these methods:

    async getCourseCutoffs(schoolId: string, admissionYearId?: string) {
        const where: any = { schoolId };
        if (admissionYearId) {
            where.admissionYearId = admissionYearId;
        }

        return this.prisma.schoolCourseCutoff.findMany({
            where,
            include: {
                course: true,
                year: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async upsertCourseCutoff(schoolId: string, dto: { courseId: string; admissionYearId: string; cutoffScore: number }) {
        const existing = await this.prisma.schoolCourseCutoff.findUnique({
            where: {
                admissionYearId_schoolId_courseId: {
                    admissionYearId: dto.admissionYearId,
                    schoolId: schoolId,
                    courseId: dto.courseId,
                },
            },
        });

        if (existing) {
            return this.prisma.schoolCourseCutoff.update({
                where: { id: existing.id },
                data: { cutoffScore: dto.cutoffScore },
                include: { course: true, year: true },
            });
        }

        return this.prisma.schoolCourseCutoff.create({
            data: {
                schoolId,
                courseId: dto.courseId,
                admissionYearId: dto.admissionYearId,
                cutoffScore: dto.cutoffScore,
            },
            include: { course: true, year: true },
        });
    }

    async getSubjectOverrides(schoolId: string, courseId: string) {
        return this.prisma.schoolCourseSubjectOverride.findMany({
            where: { schoolId, courseId },
            include: {
                subject: true,
                course: true,
                school: true,
            },
        });
    }

    async upsertSubjectOverride(
        schoolId: string,
        courseId: string,
        dto: { subjectId: string; ruleType: 'required' | 'forbidden'; note?: string }
    ) {
        const existing = await this.prisma.schoolCourseSubjectOverride.findUnique({
            where: {
                schoolId_courseId_subjectId: {
                    schoolId,
                    courseId,
                    subjectId: dto.subjectId,
                },
            },
        });

        if (existing) {
            return this.prisma.schoolCourseSubjectOverride.update({
                where: { id: existing.id },
                data: {
                    ruleType: dto.ruleType,
                    note: dto.note,
                },
                include: { subject: true },
            });
        }

        return this.prisma.schoolCourseSubjectOverride.create({
            data: {
                schoolId,
                courseId,
                subjectId: dto.subjectId,
                ruleType: dto.ruleType,
                note: dto.note,
            },
            include: { subject: true },
        });
    }

    async removeSubjectOverride(schoolId: string, overrideId: string) {
        // Verify the override belongs to this school
        const override = await this.prisma.schoolCourseSubjectOverride.findFirst({
            where: { id: overrideId, schoolId },
        });

        if (!override) {
            throw new NotFoundException('Override not found for this school');
        }

        return this.prisma.schoolCourseSubjectOverride.delete({
            where: { id: overrideId },
        });
    }
}