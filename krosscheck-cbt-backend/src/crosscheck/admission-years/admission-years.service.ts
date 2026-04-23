// /src/crosscheck/admission-years/admission-years.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAdmissionYearDto } from '../dto/create-admission-year.dto';
import { CreateGeneralCutoffDto } from '../dto/create-general-cutoff.dto';
import { UpdateAdmissionYearDto } from '../dto/update-admission-year.dto';

@Injectable()
export class AdmissionYearsService {
    constructor(private prisma: PrismaService) { }

    async list() {
        return this.prisma.admissionYear.findMany({
            orderBy: { year: 'desc' },
        });
    }

    async findOne(id: string) {
        const year = await this.prisma.admissionYear.findUnique({
            where: { id },
        });
        if (!year) throw new NotFoundException('Admission year not found');
        return year;
    }

    async create(dto: CreateAdmissionYearDto) {
        const existing = await this.prisma.admissionYear.findUnique({
            where: { year: dto.year },
        });
        if (existing) {
            throw new ConflictException(`Year ${dto.year} already exists`);
        }

        // If this is the first year, make it active
        const count = await this.prisma.admissionYear.count();
        const isActive = count === 0 ? true : dto.isActive || false;

        return this.prisma.admissionYear.create({
            data: {
                year: dto.year,
                isActive,
            },
        });
    }

    // Add to admission-years.service.ts
    async update(id: string, dto: UpdateAdmissionYearDto) {
        const year = await this.findOne(id);

        // If trying to set isActive to true, deactivate all other years first
        if (dto.isActive === true) {
            await this.prisma.admissionYear.updateMany({
                where: { isActive: true },
                data: { isActive: false },
            });
        }

        return this.prisma.admissionYear.update({
            where: { id },
            data: {
                year: dto.year,
                isActive: dto.isActive,
            },
        });
    }

    async activate(id: string) {
        // Deactivate all other years
        await this.prisma.admissionYear.updateMany({
            where: { isActive: true },
            data: { isActive: false },
        });

        // Activate the selected year
        return this.prisma.admissionYear.update({
            where: { id },
            data: { isActive: true },
        });
    }

    async getGeneralCutoffs(admissionYearId: string) {
        return this.prisma.jambGeneralCutoff.findMany({
            where: { admissionYearId },
            include: {
                category: true,
                year: true,
            },
        });
    }

    async upsertGeneralCutoff(admissionYearId: string, dto: CreateGeneralCutoffDto) {
        const existing = await this.prisma.jambGeneralCutoff.findUnique({
            where: {
                admissionYearId_schoolCategoryId: {
                    admissionYearId,
                    schoolCategoryId: dto.schoolCategoryId,
                },
            },
        });

        if (existing) {
            return this.prisma.jambGeneralCutoff.update({
                where: { id: existing.id },
                data: { minScore: dto.minScore },
                include: { category: true, year: true },
            });
        }

        return this.prisma.jambGeneralCutoff.create({
            data: {
                admissionYearId,
                schoolCategoryId: dto.schoolCategoryId,
                minScore: dto.minScore,
            },
            include: { category: true, year: true },
        });
    }
}